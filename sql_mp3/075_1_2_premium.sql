-- B75.1/75.2 incremental pilot. Run entire file in one SQL Editor request.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $guard$ BEGIN
IF COALESCE((SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.mp3c_command(uuid,text,jsonb)')),'') NOT IN ('404e12be0ac6fa537fdd9ddf5c2e063e','680eb99b5a5e485fb972da1d288eec37') THEN RAISE EXCEPTION 'Funcao divergente: mp3c_command(uuid,text,jsonb)'; END IF;
IF COALESCE((SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.mp3f_eligible(uuid,uuid)')),'') NOT IN ('9183645c36beb1931163a9f4ed7175d0','be3aa27e60980a7628e6ccaf3eb460bb') THEN RAISE EXCEPTION 'Funcao divergente: mp3f_eligible(uuid,uuid)'; END IF;
IF COALESCE((SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.mp3f_can_read(uuid,public.mp3f_posts)')),'') NOT IN ('8ed410fdf885c26489bf87892e098a3e','e2b0c603b4e1f2aa643f65a3ffc79429') THEN RAISE EXCEPTION 'Funcao divergente: mp3f_can_read(uuid,public.mp3f_posts)'; END IF;
IF COALESCE((SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.mp3f_command(uuid,text,jsonb)')),'') NOT IN ('b62d76b938291ef193bdf0144299662d','1dfcc61d958ce5cb4a581eb1c0f73a0b') THEN RAISE EXCEPTION 'Funcao divergente: mp3f_command(uuid,text,jsonb)'; END IF;
END $guard$;
ALTER TABLE public.mp3c_communities ADD COLUMN IF NOT EXISTS open_access boolean NOT NULL DEFAULT false;
ALTER TABLE public.mp3f_posts ADD COLUMN IF NOT EXISTS discoverable boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS public.mp3f_reactions(post_id uuid NOT NULL REFERENCES public.mp3f_posts(id) ON DELETE CASCADE,actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,kind text NOT NULL CHECK(kind IN ('like','save')),PRIMARY KEY(post_id,actor,kind));
CREATE INDEX IF NOT EXISTS mp3f_reactions_actor ON public.mp3f_reactions(actor,kind,post_id);
ALTER TABLE public.mp3f_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3f_reactions FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp3c_command(p_actor uuid,p_op text,p_data jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $fn$
DECLARE
 p public.mp3c_pilot%ROWTYPE; c public.mp3c_communities%ROWTYPE; m public.mp3c_members%ROWTYPE;
 target public.mp3c_members%ROWTYPE; inv public.mp3c_invites%ROWTYPE; mat public.mp3c_materials%ROWTYPE;
 v_plan text; v_name text; v_admin boolean; v_manage boolean; v_owner boolean;
 cid uuid; tid uuid; cat uuid; n int; q_kind text; q_cap int; v_day date; email_digest text;
 new_state text; new_role text; result jsonb; v_user uuid;
 denied constant jsonb := '{"ok":false,"code":"denied"}'::jsonb;
 invalid constant jsonb := '{"ok":false,"code":"invalid"}'::jsonb;
 limited constant jsonb := '{"ok":false,"code":"limit"}'::jsonb;
BEGIN
 IF p_actor IS NULL OR p_op IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 SELECT * INTO p FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled;
 IF NOT FOUND THEN
  IF p_op='availability' THEN RETURN '{"ok":true,"available":false}'::jsonb; END IF;
  RETURN denied;
 END IF;
 v_plan := public.mp3c_plan(p_actor);
 v_admin := COALESCE(v_plan IN ('minipage','agenda','loja','essencial') AND (v_plan='essencial' OR p.can_admin),false);
 IF p_op='availability' THEN
  SELECT nome_negocio INTO v_name FROM public.perfis WHERE user_id=p_actor;
  RETURN jsonb_build_object('ok',true,'available',true,'plan',v_plan,'paid',COALESCE(v_plan IN ('minipage','agenda','loja','essencial'),false),'admin',v_admin,'name',COALESCE(v_name,''),'notify',p.notify);
 END IF;
 IF v_plan IS NULL THEN RETURN '{"ok":false,"code":"upgrade"}'::jsonb; END IF;
 IF p_op='list' THEN
  RETURN jsonb_build_object('ok',true,'admin',v_admin,'notify',p.notify,'communities',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT c2.id,c2.open_access,CASE WHEN m2.state='active' THEN c2.name ELSE NULL END AS name,m2.role,m2.state,m2.created_at FROM public.mp3c_members m2 JOIN public.mp3c_communities c2 ON c2.id=m2.community_id WHERE m2.user_id=p_actor AND (v_plan<>'free' OR c2.open_access) AND m2.state IN ('active','pending','suspended','rejected') ORDER BY m2.created_at DESC LIMIT 100) x),'[]'::jsonb));
 END IF;
 IF p_op='discoverOpen' THEN RETURN jsonb_build_object('ok',true,'items',COALESCE((SELECT jsonb_agg(to_jsonb(z) ORDER BY z.name,z.id) FROM (SELECT o.id,o.name,o.description,o.segment FROM public.mp3c_communities o WHERE o.open_access AND public.mp3c_plan(o.owner_id)='essencial' AND EXISTS(SELECT 1 FROM public.mp3c_pilot a WHERE a.user_id=o.owner_id AND a.enabled) AND NOT EXISTS(SELECT 1 FROM public.mp3c_members mm WHERE mm.community_id=o.id AND mm.user_id=p_actor AND mm.state<>'left') ORDER BY o.name,o.id LIMIT 50) z),'[]'::jsonb)); END IF;
 IF p_op NOT IN ('joinOpen','detail','create','update','invite','revokeInvite','join','member','leave','category','material','removeMaterial','report','resolveReport','notify') THEN RETURN invalid; END IF;
 IF p_op<>'detail' THEN
  -- Serializa escritas por ator e por comunidade; limita tentativas mesmo quando o codigo e invalido.
  PERFORM pg_advisory_xact_lock(hashtextextended('mp3c-actor:'||p_actor::text,0));
  -- Revalidacao apos esperar o lock. O estado financeiro continua sendo a fonte existente.
  SELECT * INTO p FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
  IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
  v_plan:=public.mp3c_plan(p_actor);
  IF v_plan IS NULL THEN RETURN '{"ok":false,"code":"upgrade"}'::jsonb; END IF;
  v_admin := v_plan='essencial' OR (v_plan IN ('minipage','agenda','loja') AND p.can_admin);
  q_kind:=CASE WHEN p_op IN ('join','joinOpen') THEN 'join' ELSE 'write' END;
  q_cap:=CASE WHEN p_op IN ('join','joinOpen') THEN 10 ELSE 60 END;
  v_day:=(now() AT TIME ZONE 'UTC')::date;
  DELETE FROM public.mp3c_quota WHERE actor_id=p_actor AND day<v_day-30;
  INSERT INTO public.mp3c_quota(actor_id,day,kind,amount) VALUES(p_actor,v_day,q_kind,1)
   ON CONFLICT(actor_id,day,kind) DO UPDATE SET amount=mp3c_quota.amount+1 WHERE mp3c_quota.amount<q_cap RETURNING amount INTO n;
  IF NOT FOUND THEN RETURN limited; END IF;
 END IF;
 IF p_op='notify' THEN
  UPDATE public.mp3c_pilot SET notify=(p_data->>'enabled')::boolean WHERE user_id=p_actor;
  RETURN '{"ok":true}'::jsonb;
 END IF;
 IF p_op='create' THEN
  IF NOT v_admin THEN RETURN denied; END IF;
  IF (SELECT count(*) FROM public.mp3c_communities WHERE owner_id=p_actor AND open_access=COALESCE((p_data->>'openAccess')::boolean,false))>=1 THEN RETURN limited; END IF;
  IF COALESCE((p_data->>'openAccess')::boolean,false) AND v_plan<>'essencial' THEN RETURN denied; END IF;
  INSERT INTO public.mp3c_communities(owner_id,name,description,segment,open_access) VALUES(p_actor,p_data->>'name',COALESCE(p_data->>'description',''),p_data->>'segment',COALESCE((p_data->>'openAccess')::boolean,false)) RETURNING id INTO cid;
  INSERT INTO public.mp3c_members(community_id,user_id,role,state) VALUES(cid,p_actor,'owner','active');
  INSERT INTO public.mp3c_audit(community_id,actor_id,action,target_id) VALUES(cid,p_actor,'create',cid);
  RETURN jsonb_build_object('ok',true,'id',cid);
 END IF;
 IF p_op='join' THEN
  SELECT * INTO inv FROM public.mp3c_invites WHERE token_hash=p_data->>'tokenHash';
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"inviteInvalid"}'::jsonb; END IF;
  cid:=inv.community_id;
 ELSE
  cid:=(p_data->>'id')::uuid;
 END IF;
 IF cid IS NULL THEN RETURN invalid; END IF;
 IF p_op='detail' THEN SELECT * INTO c FROM public.mp3c_communities WHERE id=cid;
 ELSE SELECT * INTO c FROM public.mp3c_communities WHERE id=cid FOR UPDATE; END IF;
 IF NOT FOUND THEN RETURN denied; END IF;
 IF v_plan='free' AND NOT c.open_access THEN RETURN denied; END IF;
 IF c.open_access AND (public.mp3c_plan(c.owner_id) IS DISTINCT FROM 'essencial' OR NOT EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=c.owner_id AND enabled)) THEN RETURN denied; END IF;
 SELECT * INTO m FROM public.mp3c_members WHERE community_id=cid AND user_id=p_actor;
 IF p_op='joinOpen' THEN
  IF NOT c.open_access THEN RETURN denied; END IF;
  IF m.state='active' THEN RETURN jsonb_build_object('ok',true,'id',cid,'state','active'); END IF;
  IF m.id IS NOT NULL AND m.state<>'left' THEN RETURN denied; END IF;
  IF (SELECT count(*) FROM public.mp3c_members WHERE community_id=cid AND state IN ('active','pending','suspended'))>=100 OR (m.id IS NULL AND (SELECT count(*) FROM public.mp3c_members WHERE community_id=cid)>=200) OR (SELECT count(*) FROM public.mp3c_members WHERE user_id=p_actor AND state IN ('active','pending','suspended'))>=20 THEN RETURN limited; END IF;
  INSERT INTO public.mp3c_members(community_id,user_id,role,state) VALUES(cid,p_actor,'member','active') ON CONFLICT(community_id,user_id) DO UPDATE SET role='member',state='active';
  INSERT INTO public.mp3c_audit(community_id,actor_id,action) VALUES(cid,p_actor,'joinOpen');
  RETURN jsonb_build_object('ok',true,'id',cid,'state','active');
 END IF;
 IF p_op='join' THEN
  SELECT * INTO inv FROM public.mp3c_invites WHERE token_hash=p_data->>'tokenHash' AND community_id=cid FOR UPDATE;
  IF NOT FOUND OR inv.revoked_at IS NOT NULL OR inv.expires_at<=now() OR inv.uses>=inv.max_uses THEN RETURN '{"ok":false,"code":"inviteInvalid"}'::jsonb; END IF;
  IF inv.email_hash IS NOT NULL THEN
   SELECT encode(sha256(convert_to(inv.token_hash||':'||lower(btrim(u.email)),'UTF8')),'hex') INTO email_digest FROM auth.users u WHERE u.id=p_actor AND u.email_confirmed_at IS NOT NULL;
   IF email_digest IS DISTINCT FROM inv.email_hash THEN RETURN '{"ok":false,"code":"inviteInvalid"}'::jsonb; END IF;
  END IF;
  IF m.state IN ('active','pending') THEN RETURN jsonb_build_object('ok',true,'id',cid,'state',m.state); END IF;
  IF m.id IS NOT NULL AND m.state<>'left' THEN RETURN '{"ok":false,"code":"inviteInvalid"}'::jsonb; END IF;
  IF (SELECT count(*) FROM public.mp3c_members WHERE community_id=cid AND state IN ('active','pending','suspended'))>=100 OR
     (m.id IS NULL AND (SELECT count(*) FROM public.mp3c_members WHERE community_id=cid)>=200) OR
     (SELECT count(*) FROM public.mp3c_members WHERE user_id=p_actor AND state IN ('active','pending','suspended'))>=20 THEN RETURN limited; END IF;
  new_state:=CASE WHEN inv.approval_required THEN 'pending' ELSE 'active' END;
  INSERT INTO public.mp3c_members(community_id,user_id,role,state) VALUES(cid,p_actor,'member',new_state)
   ON CONFLICT(community_id,user_id) DO UPDATE SET role='member',state=excluded.state;
  UPDATE public.mp3c_invites SET uses=uses+1 WHERE id=inv.id;
  INSERT INTO public.mp3c_audit(community_id,actor_id,action) VALUES(cid,p_actor,'join');
  IF new_state='pending' THEN PERFORM public.mp3c_notify(c.owner_id,'mp3c_request'); END IF;
  RETURN jsonb_build_object('ok',true,'id',cid,'state',new_state);
 END IF;
 -- Tudo abaixo exige vinculo ativo. Respostas uniformes para IDs alheios/inexistentes.
 IF m.id IS NULL OR m.state<>'active' THEN RETURN denied; END IF;
 v_owner := m.role='owner' AND c.owner_id=p_actor AND v_admin;
 v_manage := v_owner OR (m.role='moderator' AND v_plan<>'free');
 IF p_op='detail' THEN
  result:=jsonb_build_object('ok',true,'id',cid,'name',c.name,'open_access',c.open_access,'description',c.description,'segment',c.segment,'role',m.role,'owner',v_owner,'manage',v_manage,
    'categories',COALESCE((SELECT jsonb_agg(x ORDER BY x.name) FROM (SELECT id,name FROM public.mp3c_categories WHERE community_id=cid ORDER BY name LIMIT 20) x),'[]'::jsonb),
    'materials',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT id,category_id,kind,title,body,url,created_at,updated_at FROM public.mp3c_materials WHERE community_id=cid AND state='active' ORDER BY created_at DESC LIMIT 100) x),'[]'::jsonb));
  IF v_owner THEN
   result:=result||jsonb_build_object('members',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT m2.id,m2.role,m2.state,m2.created_at,COALESCE(p2.nome_negocio,'') AS name, COALESCE(public.mp3c_plan(m2.user_id) IN ('minipage','agenda','loja','essencial') OR (c.open_access AND public.mp3c_plan(m2.user_id)='free'),false) AS eligible FROM public.mp3c_members m2 LEFT JOIN public.perfis p2 ON p2.user_id=m2.user_id WHERE m2.community_id=cid ORDER BY m2.created_at DESC LIMIT 200) x),'[]'::jsonb),
    'invites',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT id,(email_hash IS NOT NULL) AS individual,approval_required,max_uses,uses,expires_at,revoked_at,created_at FROM public.mp3c_invites WHERE community_id=cid ORDER BY created_at DESC LIMIT 50) x),'[]'::jsonb),
    'audit',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT action,created_at FROM public.mp3c_audit WHERE community_id=cid ORDER BY created_at DESC LIMIT 30) x),'[]'::jsonb));
  END IF;
  IF v_manage THEN result:=result||jsonb_build_object('reports',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT r.id,r.material_id,r.reason,r.note,r.created_at,ma.title FROM public.mp3c_reports r JOIN public.mp3c_materials ma ON ma.community_id=r.community_id AND ma.id=r.material_id WHERE r.community_id=cid AND r.state='open' ORDER BY r.created_at DESC LIMIT 200) x),'[]'::jsonb)); END IF;
  RETURN result;
 END IF;
 IF p_op='leave' THEN
  IF m.role='owner' THEN RETURN denied; END IF;
  UPDATE public.mp3c_members SET state='left',role='member' WHERE id=m.id;
  tid:=m.id;
 ELSIF p_op='report' THEN
  tid:=(p_data->>'target')::uuid;
  IF NOT EXISTS(SELECT 1 FROM public.mp3c_materials WHERE id=tid AND community_id=cid AND state='active') THEN RETURN denied; END IF;
  IF (SELECT count(*) FROM public.mp3c_reports WHERE community_id=cid)>=500 THEN RETURN limited; END IF;
  INSERT INTO public.mp3c_reports(community_id,material_id,reporter_id,reason,note) VALUES(cid,tid,p_actor,p_data->>'reason',COALESCE(p_data->>'note','')) ON CONFLICT(material_id,reporter_id) DO NOTHING;
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"duplicate"}'::jsonb; END IF;
 ELSIF p_op IN ('update','invite','revokeInvite','member') THEN
  IF NOT v_owner THEN RETURN denied; END IF;
  IF p_op='update' THEN
   UPDATE public.mp3c_communities SET name=p_data->>'name',description=COALESCE(p_data->>'description',''),segment=p_data->>'segment' WHERE id=cid;
   tid:=cid;
  ELSIF p_op='invite' THEN
   IF (SELECT count(*) FROM public.mp3c_invites WHERE community_id=cid)>=200 OR (SELECT count(*) FROM public.mp3c_invites WHERE community_id=cid AND revoked_at IS NULL AND expires_at>now() AND uses<max_uses)>=20 THEN RETURN limited; END IF;
   INSERT INTO public.mp3c_invites(community_id,token_hash,email_hash,approval_required,max_uses,expires_at) VALUES(cid,p_data->>'tokenHash',p_data->>'emailHash',(p_data->>'approval')::boolean,(p_data->>'maxUses')::int,now()+((p_data->>'days')::int * interval '1 day')) RETURNING id INTO tid;
  ELSIF p_op='revokeInvite' THEN
   tid:=(p_data->>'target')::uuid;
   UPDATE public.mp3c_invites SET revoked_at=now() WHERE id=tid AND community_id=cid AND revoked_at IS NULL;
   IF NOT FOUND THEN RETURN denied; END IF;
  ELSE
   tid:=(p_data->>'target')::uuid;
   SELECT * INTO target FROM public.mp3c_members WHERE id=tid AND community_id=cid AND role<>'owner';
   IF NOT FOUND THEN RETURN denied; END IF;
   new_state:=target.state; new_role:=target.role;
   CASE p_data->>'decision'
    WHEN 'approve' THEN IF target.state<>'pending' THEN RETURN invalid; END IF; new_state:='active';
    WHEN 'reject' THEN IF target.state<>'pending' THEN RETURN invalid; END IF; new_state:='rejected';new_role:='member';
    WHEN 'suspend' THEN IF target.state<>'active' THEN RETURN invalid; END IF; new_state:='suspended';new_role:='member';
    WHEN 'resume' THEN IF target.state<>'suspended' THEN RETURN invalid; END IF; new_state:='active';
    WHEN 'remove' THEN IF target.state NOT IN ('active','pending','suspended') THEN RETURN invalid; END IF; new_state:='removed';new_role:='member';
    WHEN 'allowReapply' THEN IF target.state NOT IN ('removed','rejected') THEN RETURN invalid; END IF;new_state:='left';new_role:='member';
    WHEN 'moderator' THEN IF target.state<>'active' OR target.role<>'member' THEN RETURN invalid; END IF;new_role:='moderator';
    WHEN 'member' THEN IF target.state<>'active' OR target.role<>'moderator' THEN RETURN invalid; END IF;new_role:='member';
    ELSE RETURN invalid;
   END CASE;
   IF new_state='active' AND NOT COALESCE((public.mp3c_plan(target.user_id) IN ('minipage','agenda','loja','essencial') OR (c.open_access AND public.mp3c_plan(target.user_id)='free' AND new_role='member')) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=target.user_id AND enabled),false) THEN RETURN denied; END IF;
   UPDATE public.mp3c_members SET role=new_role,state=new_state WHERE id=tid;
   PERFORM public.mp3c_notify(target.user_id,'mp3c_decision');
  END IF;
 ELSIF p_op IN ('category','material','removeMaterial','resolveReport') THEN
  IF NOT v_manage THEN RETURN denied; END IF;
  tid:=(p_data->>'target')::uuid;
  IF p_op='category' THEN
   IF EXISTS(SELECT 1 FROM public.mp3c_categories WHERE community_id=cid AND lower(name)=lower(p_data->>'name') AND id IS DISTINCT FROM tid) THEN RETURN '{"ok":false,"code":"duplicate"}'::jsonb; END IF;
   IF tid IS NULL THEN
    IF (SELECT count(*) FROM public.mp3c_categories WHERE community_id=cid)>=20 THEN RETURN limited; END IF;
    INSERT INTO public.mp3c_categories(community_id,name) VALUES(cid,p_data->>'name') RETURNING id INTO tid;
   ELSE UPDATE public.mp3c_categories SET name=p_data->>'name' WHERE id=tid AND community_id=cid; IF NOT FOUND THEN RETURN denied; END IF; END IF;
  ELSIF p_op='material' THEN
   IF p_data->>'rights'<>'true' OR p_data->>'rights' IS NULL THEN RETURN invalid; END IF;
   cat:=(p_data->>'category')::uuid;
   IF cat IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp3c_categories WHERE id=cat AND community_id=cid) THEN RETURN denied; END IF;
   IF tid IS NULL THEN
    IF (SELECT count(*) FROM public.mp3c_materials WHERE community_id=cid)>=200 OR (SELECT count(*) FROM public.mp3c_materials WHERE community_id=cid AND state='active')>=100 THEN RETURN limited; END IF;
    INSERT INTO public.mp3c_materials(community_id,category_id,author_id,kind,title,body,url) VALUES(cid,cat,p_actor,p_data->>'kind',p_data->>'title',COALESCE(p_data->>'body',''),p_data->>'url') RETURNING id INTO tid;
    FOR v_user IN SELECT user_id FROM public.mp3c_members WHERE community_id=cid AND state='active' AND user_id<>p_actor LIMIT 100 LOOP PERFORM public.mp3c_notify(v_user,'mp3c_material'); END LOOP;
   ELSE
    UPDATE public.mp3c_materials SET category_id=cat,kind=p_data->>'kind',title=p_data->>'title',body=COALESCE(p_data->>'body',''),url=p_data->>'url',rights_confirmed_at=now(),updated_at=now() WHERE id=tid AND community_id=cid AND state='active';
    IF NOT FOUND THEN RETURN denied; END IF;
   END IF;
  ELSIF p_op='removeMaterial' THEN
   UPDATE public.mp3c_materials SET state='removed',updated_at=now() WHERE id=tid AND community_id=cid AND state='active'; IF NOT FOUND THEN RETURN denied; END IF;
   UPDATE public.mp3c_reports SET state='resolved' WHERE material_id=tid AND community_id=cid AND state='open';
  ELSE
   UPDATE public.mp3c_reports SET state='resolved' WHERE id=tid AND community_id=cid AND state='open'; IF NOT FOUND THEN RETURN denied; END IF;
  END IF;
 ELSE RETURN invalid;
 END IF;
 INSERT INTO public.mp3c_audit(community_id,actor_id,action,target_id) VALUES(cid,p_actor,CASE WHEN p_op='member' THEN 'member:'||(p_data->>'decision') ELSE p_op END,tid);
 RETURN jsonb_build_object('ok',true,'id',tid);
END $fn$;
CREATE OR REPLACE FUNCTION public.mp3f_eligible(a uuid,c uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(public.mp3c_plan(a) IS NOT NULL AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=a AND enabled) AND (c IS NULL OR EXISTS(SELECT 1 FROM public.mp3c_communities z WHERE z.id=c AND (NOT z.open_access OR (public.mp3c_plan(z.owner_id)='essencial' AND EXISTS(SELECT 1 FROM public.mp3c_pilot zz WHERE zz.user_id=z.owner_id AND zz.enabled))))) AND (c IS NULL OR ((public.mp3c_plan(a) IN ('minipage','agenda','loja','essencial') OR (public.mp3c_plan(a)='free' AND EXISTS(SELECT 1 FROM public.mp3c_communities o WHERE o.id=c AND o.open_access AND public.mp3c_plan(o.owner_id)='essencial' AND EXISTS(SELECT 1 FROM public.mp3c_pilot k WHERE k.user_id=o.owner_id AND k.enabled)))) AND EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=c AND user_id=a AND state='active'))),false)
$$;
CREATE OR REPLACE FUNCTION public.mp3f_can_read(a uuid,p public.mp3f_posts) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.mp3f_eligible(a,p.community_id) AND public.mp3f_eligible(p.author,p.community_id) AND NOT public.mp3f_blocked(a,p.author) AND (CASE WHEN p.community_id IS NOT NULL THEN p.state='active' ELSE (p.author=a AND p.state IN ('pending','active','rejected')) OR (p.state='active' AND EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p.author AND visible AND NOT suspended) AND (p.discoverable OR EXISTS(SELECT 1 FROM public.mp3e_edges WHERE actor=a AND target=p.author AND kind='follow'))) END)
$$;
CREATE OR REPLACE FUNCTION public.mp3f_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
 c uuid; cat uuid; pid uuid; target uuid; p public.mp3f_posts%ROWTYPE; cm public.mp3f_comments%ROWTYPE; rep public.mp3f_reports%ROWTYPE; mgr boolean; q text; typ text; ttl text; txt text; opt jsonb; pg int; n int; cap int; quota text; items jsonb; vote_choice int; why text; decision text; own boolean;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 IF p_op NOT IN ('availability','list','create','comments','comment','vote','report','remove','removeComment','queue','decide','react') OR p_op IS NULL THEN RETURN invalid; END IF;
 IF COALESCE(p_data->>'community','')<>'' THEN IF (p_data->>'community') !~ '^[0-9a-fA-F-]{36}$' THEN RETURN invalid; END IF; c:=(p_data->>'community')::uuid; END IF;
 IF NOT public.mp3f_eligible(p_actor,c) THEN IF p_op='availability' THEN RETURN '{"ok":true,"available":false}'; END IF; RETURN denied; END IF;
 mgr:=CASE WHEN c IS NULL THEN EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled AND can_admin) ELSE EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=c AND user_id=p_actor AND state='active' AND role IN ('owner','moderator') AND public.mp3c_plan(p_actor)<>'free') END;
 IF p_op='availability' THEN RETURN jsonb_build_object('ok',true,'available',true,'manager',mgr); END IF;
 IF p_op IN ('create','comment','vote','report','remove','removeComment','decide','react') THEN PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0)); IF c IS NOT NULL THEN PERFORM 1 FROM public.mp3c_communities WHERE id=c FOR UPDATE; END IF; IF NOT public.mp3f_eligible(p_actor,c) THEN RETURN denied; END IF; mgr:=CASE WHEN c IS NULL THEN EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled AND can_admin) ELSE EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=c AND user_id=p_actor AND state='active' AND role IN ('owner','moderator') AND public.mp3c_plan(p_actor)<>'free') END; END IF;
 quota:=CASE WHEN p_op='create' THEN 'post' WHEN p_op IN ('comment','vote','report','react') THEN p_op ELSE 'read' END;
 cap:=CASE quota WHEN 'post' THEN 10 WHEN 'comment' THEN 50 WHEN 'vote' THEN 50 WHEN 'report' THEN 20 WHEN 'react' THEN 100 ELSE 300 END;
 IF p_op NOT IN ('remove','removeComment','decide') THEN
 DELETE FROM public.mp3f_budget WHERE actor=p_actor AND day<(now() AT TIME ZONE 'UTC')::date;
 INSERT INTO public.mp3f_budget(actor,day,kind,amount) VALUES(p_actor,(now() AT TIME ZONE 'UTC')::date,quota,1) ON CONFLICT(actor,day,kind) DO UPDATE SET amount=public.mp3f_budget.amount+1 WHERE public.mp3f_budget.amount<cap RETURNING amount INTO n;
 IF n IS NULL THEN RETURN limited; END IF; END IF;
 IF p_op IN ('list','comments','queue') THEN IF COALESCE(p_data->>'page','0') !~ '^[0-9]{1,2}$' THEN RETURN invalid; END IF; pg:=COALESCE(p_data->>'page','0')::int; IF pg>49 THEN RETURN invalid; END IF; END IF;
 IF p_op='list' THEN
  q:=btrim(COALESCE(p_data->>'q','')); typ:=COALESCE(p_data->>'kind',''); IF char_length(q)>80 OR typ NOT IN ('','discussion','question','poll','product','event','service','release','campaign','update') THEN RETURN invalid; END IF;
  IF COALESCE(p_data->>'category','')<>'' THEN cat:=(p_data->>'category')::uuid; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.created_at DESC,s.id DESC),'[]'::jsonb) INTO items FROM (
   SELECT x.id,x.kind,x.title,x.body,x.options,x.state,x.created_at,x.author=p_actor AS own,catg.name AS category, x.discoverable, EXISTS(SELECT 1 FROM public.mp3f_reactions rr WHERE rr.post_id=x.id AND rr.actor=p_actor AND rr.kind='like') AS liked, EXISTS(SELECT 1 FROM public.mp3f_reactions rr WHERE rr.post_id=x.id AND rr.actor=p_actor AND rr.kind='save') AS saved,
   CASE WHEN c IS NULL AND v.slug ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' THEN v.slug ELSE NULL END AS slug,left(COALESCE(NULLIF(v.nome_negocio,''),v.slug,''),120) AS name,
   (SELECT count(*) FROM public.mp3f_comments k WHERE k.post_id=x.id AND NOT k.removed AND public.mp3f_eligible(k.author,c) AND NOT public.mp3f_blocked(p_actor,k.author)) AS comments,
   (SELECT vv.choice FROM public.mp3f_votes vv WHERE vv.post_id=x.id AND vv.actor=p_actor) AS voted,
   CASE WHEN x.kind='poll' THEN (SELECT COALESCE(jsonb_agg(z.total ORDER BY z.i),'[]'::jsonb) FROM (SELECT i,(SELECT count(*) FROM public.mp3f_votes w WHERE w.post_id=x.id AND w.choice=i AND public.mp3f_eligible(w.actor,c) AND NOT public.mp3f_blocked(p_actor,w.actor)) AS total FROM generate_series(0,jsonb_array_length(x.options)-1) i) z) ELSE '[]'::jsonb END AS totals
   FROM public.mp3f_posts x LEFT JOIN public.perfis_publicos v ON v.user_id=x.author LEFT JOIN public.mp3c_categories catg ON catg.id=x.category_id AND catg.community_id=x.community_id
   WHERE x.community_id IS NOT DISTINCT FROM c AND public.mp3f_can_read(p_actor,x) AND (q='' OR strpos(lower(x.title||' '||x.body),lower(q))>0) AND (typ='' OR x.kind=typ) AND (cat IS NULL OR x.category_id=cat) AND (c IS NOT NULL OR CASE COALESCE(p_data->>'tab','following') WHEN 'following' THEN x.author=p_actor OR EXISTS(SELECT 1 FROM public.mp3e_edges ee WHERE ee.actor=p_actor AND ee.target=x.author AND ee.kind='follow') WHEN 'discover' THEN x.state='active' WHEN 'opportunities' THEN x.state='active' AND x.kind IN ('product','campaign','release') WHEN 'saved' THEN x.state='active' AND EXISTS(SELECT 1 FROM public.mp3f_reactions rr WHERE rr.post_id=x.id AND rr.actor=p_actor AND rr.kind='save') ELSE false END) ORDER BY x.created_at DESC,x.id DESC LIMIT 11 OFFSET pg*10
  ) s;
  RETURN jsonb_build_object('ok',true,'items',CASE WHEN jsonb_array_length(items)>10 THEN items-10 ELSE items END,'more',jsonb_array_length(items)>10 AND pg<49,'manager',mgr);
 END IF;
 IF p_op='create' THEN
  typ:=COALESCE(p_data->>'kind',''); ttl:=btrim(COALESCE(p_data->>'title','')); txt:=btrim(COALESCE(p_data->>'body','')); opt:=COALESCE(p_data->'options','[]'::jsonb);
  IF char_length(ttl) NOT BETWEEN 1 AND 120 OR char_length(txt)>1500 OR jsonb_typeof(opt) IS DISTINCT FROM 'array' OR p_data->'consent' IS DISTINCT FROM 'true'::jsonb THEN RETURN invalid; END IF;
  IF c IS NULL THEN
   IF typ NOT IN ('product','event','service','release','campaign','update') OR NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN denied; END IF;
  ELSE
   IF typ NOT IN ('discussion','question','poll') THEN RETURN invalid; END IF;
   IF COALESCE(p_data->>'category','')<>'' THEN cat:=(p_data->>'category')::uuid; IF NOT EXISTS(SELECT 1 FROM public.mp3c_categories WHERE id=cat AND community_id=c) THEN RETURN denied; END IF; END IF;
  END IF;
  IF (ttl||' '||txt) ~* '(https?://|www\.|[[:alnum:]_.%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,})' THEN RETURN invalid; END IF;
  IF typ='poll' THEN IF jsonb_array_length(opt) NOT BETWEEN 2 AND 4 OR EXISTS(SELECT 1 FROM jsonb_array_elements(opt) o WHERE jsonb_typeof(o)<>'string' OR char_length(btrim(o#>>'{}')) NOT BETWEEN 1 AND 80 OR (o#>>'{}') ~* '(https?://|www\.|@)') OR (SELECT count(DISTINCT lower(btrim(o#>>'{}'))) FROM jsonb_array_elements(opt) o)<>jsonb_array_length(opt) THEN RETURN invalid; END IF; ELSE IF opt<>'[]'::jsonb THEN RETURN invalid; END IF; END IF;
  INSERT INTO public.mp3f_posts(author,community_id,category_id,kind,title,body,options,state,discoverable) VALUES(p_actor,c,cat,typ,ttl,txt,opt,CASE WHEN c IS NULL THEN 'pending' ELSE 'active' END,c IS NULL AND COALESCE(p_data->'discoverable'='true'::jsonb,false)) RETURNING id INTO pid;
  RETURN jsonb_build_object('ok',true,'id',pid);
 END IF;
 IF p_op='queue' THEN
  IF NOT mgr THEN RETURN denied; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.created_at,s.id),'[]'::jsonb) INTO items FROM (
   SELECT x.id,x.title,x.body,x.kind,x.state,x.created_at,NULL::uuid AS report_id,NULL::uuid AS comment_id,NULL::text AS reason FROM public.mp3f_posts x WHERE c IS NULL AND x.community_id IS NULL AND x.state='pending'
   UNION ALL SELECT x.id,x.title,CASE WHEN r.comment_id IS NULL THEN x.body ELSE COALESCE(k.body,'') END,x.kind,x.state,r.created_at,r.id,r.comment_id,r.reason FROM public.mp3f_reports r JOIN public.mp3f_posts x ON x.id=r.post_id LEFT JOIN public.mp3f_comments k ON k.id=r.comment_id AND k.post_id=x.id WHERE x.community_id IS NOT DISTINCT FROM c AND NOT r.resolved AND x.state<>'removed' AND (r.comment_id IS NULL OR NOT k.removed)
   ORDER BY created_at,id LIMIT 11 OFFSET pg*10
  ) s; RETURN jsonb_build_object('ok',true,'items',CASE WHEN jsonb_array_length(items)>10 THEN items-10 ELSE items END,'more',jsonb_array_length(items)>10 AND pg<49);
 END IF;
 IF COALESCE(p_data->>'id','') !~ '^[0-9a-fA-F-]{36}$' THEN RETURN invalid; END IF; pid:=(p_data->>'id')::uuid;
 SELECT * INTO p FROM public.mp3f_posts WHERE id=pid AND community_id IS NOT DISTINCT FROM c; IF NOT FOUND THEN RETURN denied; END IF; own:=p.author=p_actor;
 IF p_op='decide' THEN
  IF NOT mgr THEN RETURN denied; END IF; decision:=COALESCE(p_data->>'decision','');
  IF COALESCE(p_data->>'reportId','')<>'' THEN
   SELECT * INTO rep FROM public.mp3f_reports WHERE id=(p_data->>'reportId')::uuid AND post_id=pid AND NOT resolved; IF NOT FOUND OR decision NOT IN ('dismiss','remove') THEN RETURN invalid; END IF;
   IF decision='remove' THEN IF rep.comment_id IS NULL THEN UPDATE public.mp3f_posts SET state='removed',body='',options=CASE WHEN kind='poll' THEN '["—","—"]'::jsonb ELSE '[]'::jsonb END,title='—' WHERE id=pid; UPDATE public.mp3f_comments SET removed=true,body='—' WHERE post_id=pid; DELETE FROM public.mp3f_votes WHERE post_id=pid; UPDATE public.mp3f_reports SET resolved=true WHERE post_id=pid; ELSE UPDATE public.mp3f_comments SET removed=true,body='—' WHERE id=rep.comment_id AND post_id=pid; UPDATE public.mp3f_reports SET resolved=true WHERE comment_id=rep.comment_id; END IF; END IF;
   UPDATE public.mp3f_reports SET resolved=true WHERE id=rep.id; target:=rep.id;
  ELSE
   IF c IS NOT NULL OR p.state<>'pending' OR decision NOT IN ('approve','reject') THEN RETURN invalid; END IF; IF own THEN RETURN denied; END IF;
   IF decision='approve' AND (NOT public.mp3f_eligible(p.author,NULL) OR NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p.author AND visible AND NOT suspended)) THEN RETURN denied; END IF;
   UPDATE public.mp3f_posts SET state=CASE WHEN decision='approve' THEN 'active' ELSE 'rejected' END WHERE id=pid; target:=pid;
  END IF;
  INSERT INTO public.mp3f_audit(actor,community_id,target,action) VALUES(p_actor,c,target,decision); RETURN '{"ok":true}';
 END IF;
 IF p_op='remove' THEN IF NOT (own OR mgr) THEN RETURN denied; END IF; UPDATE public.mp3f_posts SET state='removed',title='—',body='',options=CASE WHEN kind='poll' THEN '["—","—"]'::jsonb ELSE '[]'::jsonb END WHERE id=pid; UPDATE public.mp3f_comments SET removed=true,body='—' WHERE post_id=pid; UPDATE public.mp3f_reports SET resolved=true WHERE post_id=pid; DELETE FROM public.mp3f_votes WHERE post_id=pid; INSERT INTO public.mp3f_audit(actor,community_id,target,action) VALUES(p_actor,c,pid,'remove'); RETURN '{"ok":true}'; END IF;
 IF p_op='removeComment' THEN SELECT * INTO cm FROM public.mp3f_comments WHERE id=(p_data->>'commentId')::uuid AND post_id=pid; IF NOT FOUND OR NOT (cm.author=p_actor OR mgr) THEN RETURN denied; END IF; UPDATE public.mp3f_comments SET removed=true,body='—' WHERE id=cm.id; UPDATE public.mp3f_reports SET resolved=true WHERE comment_id=cm.id; INSERT INTO public.mp3f_audit(actor,community_id,target,action) VALUES(p_actor,c,cm.id,'removeComment'); RETURN '{"ok":true}'; END IF;
 IF NOT public.mp3f_can_read(p_actor,p) OR p.state<>'active' THEN RETURN denied; END IF;
 IF p_op='react' THEN
  IF c IS NOT NULL OR COALESCE(p_data->>'reaction','') NOT IN ('like','save') OR jsonb_typeof(p_data->'enabled') IS DISTINCT FROM 'boolean' THEN RETURN invalid; END IF;
  IF (p_data->>'enabled')::boolean THEN
   IF (SELECT count(*) FROM public.mp3f_reactions WHERE actor=p_actor)>=1000 AND NOT EXISTS(SELECT 1 FROM public.mp3f_reactions WHERE actor=p_actor AND post_id=pid AND kind=p_data->>'reaction') THEN RETURN limited; END IF;
   INSERT INTO public.mp3f_reactions(post_id,actor,kind) VALUES(pid,p_actor,p_data->>'reaction') ON CONFLICT DO NOTHING;
  ELSE DELETE FROM public.mp3f_reactions WHERE post_id=pid AND actor=p_actor AND kind=p_data->>'reaction'; END IF;
  RETURN '{"ok":true}';
 END IF;
 IF p_op='comments' THEN
  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.created_at,s.id),'[]'::jsonb) INTO items FROM (SELECT k.id,k.body,k.created_at,k.author=p_actor AS own,left(COALESCE(NULLIF(v.nome_negocio,''),v.slug,''),120) AS name FROM public.mp3f_comments k LEFT JOIN public.perfis_publicos v ON v.user_id=k.author WHERE k.post_id=pid AND NOT k.removed AND public.mp3f_eligible(k.author,c) AND NOT public.mp3f_blocked(p_actor,k.author) AND (c IS NOT NULL OR EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=k.author AND visible AND NOT suspended)) ORDER BY k.created_at,k.id LIMIT 11 OFFSET pg*10) s;
  RETURN jsonb_build_object('ok',true,'items',CASE WHEN jsonb_array_length(items)>10 THEN items-10 ELSE items END,'more',jsonb_array_length(items)>10 AND pg<49);
 END IF;
 IF p_op='comment' THEN
  -- Comentários somente dentro da comunidade; feed V1 é de leitura e divulgação.
  IF c IS NULL THEN RETURN denied; END IF; txt:=btrim(COALESCE(p_data->>'body','')); IF char_length(txt) NOT BETWEEN 1 AND 500 OR txt ~* '(https?://|www\.|[[:alnum:]_.%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,})' THEN RETURN invalid; END IF;
  INSERT INTO public.mp3f_comments(post_id,author,body) VALUES(pid,p_actor,txt); RETURN '{"ok":true}';
 END IF;
 IF p_op='vote' THEN IF p.kind<>'poll' OR c IS NULL OR COALESCE(p_data->>'choice','') !~ '^[0-3]$' THEN RETURN invalid; END IF; vote_choice:=(p_data->>'choice')::int; IF vote_choice>=jsonb_array_length(p.options) THEN RETURN invalid; END IF; INSERT INTO public.mp3f_votes(post_id,actor,choice) VALUES(pid,p_actor,vote_choice) ON CONFLICT(post_id,actor) DO UPDATE SET choice=EXCLUDED.choice; RETURN '{"ok":true}'; END IF;
 IF p_op='report' THEN
  why:=COALESCE(p_data->>'reason',''); IF why NOT IN ('spam','misleading','abuse','rights','other') THEN RETURN invalid; END IF;
  IF COALESCE(p_data->>'commentId','')<>'' THEN SELECT * INTO cm FROM public.mp3f_comments WHERE id=(p_data->>'commentId')::uuid AND post_id=pid AND NOT removed; IF NOT FOUND OR cm.author=p_actor OR NOT public.mp3f_eligible(cm.author,c) OR public.mp3f_blocked(p_actor,cm.author) THEN RETURN denied; END IF; target:=cm.id; ELSE IF own THEN RETURN denied; END IF; END IF;
  INSERT INTO public.mp3f_reports(post_id,comment_id,actor,reason) VALUES(pid,target,p_actor,why) ON CONFLICT DO NOTHING; RETURN '{"ok":true}';
 END IF;
 RETURN invalid;
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
-- Private storage; restrictive policies prevent existing permissive policies from granting client access.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('mp3-library-pilot','mp3-library-pilot',false,2097152,ARRAY['application/pdf','image/png','image/jpeg']) ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp3-library-pilot' AND NOT public AND file_size_limit=2097152 AND allowed_mime_types @> ARRAY['application/pdf','image/png','image/jpeg'] AND allowed_mime_types <@ ARRAY['application/pdf','image/png','image/jpeg']) THEN RAISE EXCEPTION 'Bucket divergente'; END IF; END $$;
DROP POLICY IF EXISTS mp3_library_pilot_isolation ON storage.objects;
CREATE POLICY mp3_library_pilot_isolation ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id<>'mp3-library-pilot') WITH CHECK(bucket_id<>'mp3-library-pilot');
CREATE TABLE IF NOT EXISTS public.mp3c_files(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), community_id uuid NOT NULL REFERENCES public.mp3c_communities(id), category_id uuid,
 author uuid REFERENCES auth.users(id) ON DELETE SET NULL, title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120), mime text NOT NULL CHECK(mime IN ('application/pdf','image/png','image/jpeg')),
 bytes int NOT NULL CHECK(bytes BETWEEN 1 AND 2097152), state text NOT NULL CHECK(state IN ('reserved','active','deleting')), pinned boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(community_id,category_id) REFERENCES public.mp3c_categories(community_id,id));
CREATE INDEX IF NOT EXISTS mp3c_files_list ON public.mp3c_files(community_id,state,pinned DESC,created_at DESC);
ALTER TABLE public.mp3c_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3c_files FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp3c_file_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE cid uuid; fid uuid; cat uuid; m public.mp3c_members%ROWTYPE; f public.mp3c_files%ROWTYPE; manage boolean; title text; mime text; sz int; recipient uuid; items jsonb; denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}';
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR p_op NOT IN ('list','reserve','activate','abort','read','remove','purge','pin') THEN RETURN invalid; END IF;
 cid:=(p_data->>'community')::uuid;
 IF cid IS NULL THEN RETURN invalid; END IF;
 IF p_op<>'list' AND p_op<>'read' THEN PERFORM 1 FROM public.mp3c_communities WHERE id=cid FOR UPDATE; END IF;
 IF NOT public.mp3f_eligible(p_actor,cid) THEN RETURN denied; END IF;
 IF EXISTS(SELECT 1 FROM public.mp3c_communities c WHERE c.id=cid AND c.open_access AND public.mp3c_plan(c.owner_id) IS DISTINCT FROM 'essencial') THEN RETURN denied; END IF;
 SELECT * INTO m FROM public.mp3c_members WHERE community_id=cid AND user_id=p_actor AND state='active';
 IF NOT FOUND THEN RETURN denied; END IF;
 manage:=m.role IN ('owner','moderator') AND public.mp3c_plan(p_actor)='essencial' AND EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno');
 IF p_op='list' THEN SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.pinned DESC,x.created_at DESC,x.id),'[]') INTO items FROM (SELECT id,title,category_id,mime,bytes,pinned,created_at FROM public.mp3c_files WHERE community_id=cid AND state='active' ORDER BY pinned DESC,created_at DESC,id LIMIT 100) x; RETURN jsonb_build_object('ok',true,'items',items,'manager',manage); END IF;
 IF p_op NOT IN ('read') AND NOT manage THEN RETURN denied; END IF;
 IF p_op='reserve' THEN
  IF p_data->'rights' IS DISTINCT FROM 'true'::jsonb THEN RETURN invalid; END IF;
  title:=btrim(COALESCE(p_data->>'title',''));mime:=p_data->>'mime';sz:=(p_data->>'bytes')::int;cat:=(p_data->>'category')::uuid;
  IF char_length(title) NOT BETWEEN 1 AND 120 OR mime NOT IN ('application/pdf','image/png','image/jpeg') OR sz NOT BETWEEN 1 AND 2097152 OR (cat IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp3c_categories WHERE id=cat AND community_id=cid)) THEN RETURN invalid; END IF;
  IF (SELECT count(*) FROM public.mp3c_files WHERE community_id=cid)>=100 OR (SELECT COALESCE(sum(bytes),0) FROM public.mp3c_files WHERE community_id=cid)+sz>52428800 THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp3c_files(community_id,category_id,author,title,mime,bytes,state) VALUES(cid,cat,p_actor,title,mime,sz,'reserved') RETURNING id INTO fid;
  RETURN jsonb_build_object('ok',true,'id',fid);
 END IF;
 fid:=(p_data->>'id')::uuid; SELECT * INTO f FROM public.mp3c_files WHERE id=fid AND community_id=cid;
 IF NOT FOUND THEN RETURN denied; END IF;
 IF p_op='read' THEN
  IF f.state<>'active' THEN RETURN denied; END IF;
  RETURN jsonb_build_object('ok',true,'mime',f.mime,'bytes',f.bytes);
 END IF;
 IF p_op='activate' AND f.state='reserved' AND f.author=p_actor THEN UPDATE public.mp3c_files SET state='active' WHERE id=fid; INSERT INTO public.mp3c_audit(community_id,actor_id,action,target_id) VALUES(cid,p_actor,'fileUpload',fid); FOR recipient IN SELECT user_id FROM public.mp3c_members WHERE community_id=cid AND state='active' AND user_id<>p_actor LIMIT 100 LOOP PERFORM public.mp3c_notify(recipient,'mp3c_material'); END LOOP; RETURN '{"ok":true}'; END IF;
 IF p_op='abort' AND f.state='reserved' AND f.author=p_actor THEN DELETE FROM public.mp3c_files WHERE id=fid; RETURN '{"ok":true}'; END IF;
 IF p_op='pin' AND f.state='active' AND jsonb_typeof(p_data->'enabled')='boolean' THEN UPDATE public.mp3c_files SET pinned=(p_data->>'enabled')::boolean WHERE id=fid; RETURN '{"ok":true}'; END IF;
 IF p_op='remove' AND f.state IN ('active','deleting') THEN UPDATE public.mp3c_files SET state='deleting' WHERE id=fid; RETURN '{"ok":true}'; END IF;
 IF p_op='purge' AND f.state='deleting' THEN DELETE FROM public.mp3c_files WHERE id=fid; INSERT INTO public.mp3c_audit(community_id,actor_id,action,target_id) VALUES(cid,p_actor,'fileRemove',fid); RETURN '{"ok":true}'; END IF;
 RETURN denied;
EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp3c_file_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3c_file_command(uuid,text,jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.mp3c_command(uuid,text,jsonb),public.mp3f_command(uuid,text,jsonb),public.mp3f_eligible(uuid,uuid),public.mp3f_can_read(uuid,public.mp3f_posts) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3c_command(uuid,text,jsonb),public.mp3f_command(uuid,text,jsonb) TO service_role;
COMMIT;
