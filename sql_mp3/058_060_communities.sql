-- MiniPage 3.0 B58-60. Aditivo. Execute como administrador no SQL Editor.
-- Nenhum acesso direto do browser; a API valida o Bearer, flag e chama RPC exclusiva do servidor.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE TABLE IF NOT EXISTS public.mp3c_pilot (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 enabled boolean NOT NULL DEFAULT false,
 can_admin boolean NOT NULL DEFAULT false,
 notify boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.mp3c_communities (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
 description text NOT NULL DEFAULT '' CHECK (char_length(description)<=1500),
 segment text NOT NULL CHECK(segment IN ('general','affiliate','creator','mentor','beauty','design','artist','business','services','education','health','personal')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mp3c_owner_idx ON public.mp3c_communities(owner_id);
CREATE TABLE IF NOT EXISTS public.mp3c_members (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role text NOT NULL CHECK(role IN ('owner','moderator','member')),
 state text NOT NULL CHECK(state IN ('active','pending','suspended','removed','left','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(community_id,user_id),
 CHECK(role<>'owner' OR state='active')
);
CREATE UNIQUE INDEX IF NOT EXISTS mp3c_one_owner_idx ON public.mp3c_members(community_id) WHERE role='owner';
CREATE INDEX IF NOT EXISTS mp3c_member_user_idx ON public.mp3c_members(user_id,state,community_id);
CREATE TABLE IF NOT EXISTS public.mp3c_categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 80),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(community_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS mp3c_category_name_idx ON public.mp3c_categories(community_id,lower(name));
CREATE TABLE IF NOT EXISTS public.mp3c_materials (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 category_id uuid,
 author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 kind text NOT NULL CHECK(kind IN ('material','notice')),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 body text NOT NULL DEFAULT '' CHECK(char_length(body)<=4000),
 url text CHECK(url IS NULL OR (char_length(url)<=2048 AND url ~ '^https://')),
 state text NOT NULL DEFAULT 'active' CHECK(state IN ('active','removed')),
 rights_confirmed_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(community_id,id),
 FOREIGN KEY(community_id,category_id) REFERENCES public.mp3c_categories(community_id,id)
);
CREATE INDEX IF NOT EXISTS mp3c_materials_list_idx ON public.mp3c_materials(community_id,state,created_at DESC);
CREATE TABLE IF NOT EXISTS public.mp3c_invites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 email_hash text CHECK(email_hash IS NULL OR email_hash ~ '^[a-f0-9]{64}$'),
 approval_required boolean NOT NULL DEFAULT true,
 max_uses integer NOT NULL CHECK(max_uses BETWEEN 1 AND 100),
 uses integer NOT NULL DEFAULT 0 CHECK(uses>=0 AND uses<=max_uses),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(email_hash IS NULL OR max_uses=1)
);
CREATE INDEX IF NOT EXISTS mp3c_invites_list_idx ON public.mp3c_invites(community_id,created_at DESC);
CREATE TABLE IF NOT EXISTS public.mp3c_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 material_id uuid NOT NULL,
 reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 reason text NOT NULL CHECK(reason IN ('spam','rights','unsafe','other')),
 note text NOT NULL DEFAULT '' CHECK(char_length(note)<=500),
 state text NOT NULL DEFAULT 'open' CHECK(state IN ('open','resolved')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(material_id,reporter_id),
 FOREIGN KEY(community_id,material_id) REFERENCES public.mp3c_materials(community_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS mp3c_reports_list_idx ON public.mp3c_reports(community_id,state,created_at DESC);
CREATE TABLE IF NOT EXISTS public.mp3c_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 action text NOT NULL CHECK(char_length(action)<=40),
 target_id uuid,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mp3c_audit_list_idx ON public.mp3c_audit(community_id,created_at DESC);
CREATE TABLE IF NOT EXISTS public.mp3c_quota (
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 day date NOT NULL,
 kind text NOT NULL CHECK(kind IN ('write','join')),
 amount int NOT NULL CHECK(amount>0),
 PRIMARY KEY(actor_id,day,kind)
);
-- RLS por negacao total no acesso direto. O RPC exclusivo valida propriedade, vinculo, papel e plano a cada chamada.
DO $guard$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['mp3c_pilot','mp3c_communities','mp3c_members','mp3c_categories','mp3c_materials','mp3c_invites','mp3c_reports','mp3c_audit','mp3c_quota'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role',t);
 END LOOP;
END $guard$;
REVOKE ALL ON SEQUENCE public.mp3c_audit_id_seq FROM PUBLIC, anon, authenticated, service_role;

-- Equivalente estrito ao B56 policy.ts (inclui em_atraso ate downgrade servidor; nao normaliza planos legados).
CREATE OR REPLACE FUNCTION public.mp3c_plan(p_actor uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $fn$
 SELECT p.plano_tipo FROM public.perfis p
 WHERE p.user_id=p_actor
 AND p.plano_tipo IN ('free','minipage','agenda','loja','essencial')
 AND (p.modalidade_acesso IS NULL OR p.modalidade_acesso IN ('comercial','parceria','cortesia','interno'))
 AND (p.status_acesso='ativo' OR (p.status_acesso='em_atraso'
   AND COALESCE(p.modalidade_acesso,'comercial')='comercial'
   AND p.primeiro_pagamento_confirmado IS TRUE AND p.plano_tipo<>'free'))
 AND (p.plano_tipo='free' OR p.modalidade_acesso IN ('parceria','cortesia','interno') OR p.primeiro_pagamento_confirmado IS TRUE)
$fn$;
REVOKE ALL ON FUNCTION public.mp3c_plan(uuid) FROM PUBLIC, anon, authenticated, service_role;

-- Notificacoes genericas (sem nome da comunidade, conteudo, token, contato ou ID privado).
-- Agrupa por destinatario/tipo/dia. Sem WhatsApp automatico, polling novo ou disparo externo.
CREATE OR REPLACE FUNCTION public.mp3c_notify(p_target uuid,p_type text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $fn$
BEGIN
 IF p_type NOT IN ('mp3c_request','mp3c_decision','mp3c_material') THEN RETURN; END IF;
 INSERT INTO public.notificacoes(id,perfil_id,destinatario_user_id,tipo,titulo,mensagem,link,lida,created_at,updated_at)
 SELECT gen_random_uuid(),p.id,p.user_id,p_type,'Comunidades','Abra Comunidades para consultar atualizações.','/painel/comunidades',false,now(),now()
 FROM public.perfis p JOIN public.mp3c_pilot a ON a.user_id=p.user_id AND a.enabled AND a.notify
 WHERE p.user_id=p_target AND public.mp3c_plan(p_target) IN ('minipage','agenda','loja','essencial')
 AND NOT EXISTS (SELECT 1 FROM public.notificacoes n WHERE n.destinatario_user_id=p_target AND n.tipo=p_type AND n.created_at>=date_trunc('day',now()));
END $fn$;
REVOKE ALL ON FUNCTION public.mp3c_notify(uuid,text) FROM PUBLIC, anon, authenticated, service_role;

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
 IF v_plan IS NULL OR v_plan='free' THEN RETURN '{"ok":false,"code":"upgrade"}'::jsonb; END IF;
 IF p_op='list' THEN
  RETURN jsonb_build_object('ok',true,'admin',v_admin,'notify',p.notify,'communities',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT c2.id,CASE WHEN m2.state='active' THEN c2.name ELSE NULL END AS name,m2.role,m2.state,m2.created_at FROM public.mp3c_members m2 JOIN public.mp3c_communities c2 ON c2.id=m2.community_id WHERE m2.user_id=p_actor AND m2.state IN ('active','pending','suspended','rejected') ORDER BY m2.created_at DESC LIMIT 100) x),'[]'::jsonb));
 END IF;
 IF p_op NOT IN ('detail','create','update','invite','revokeInvite','join','member','leave','category','material','removeMaterial','report','resolveReport','notify') THEN RETURN invalid; END IF;
 IF p_op<>'detail' THEN
  -- Serializa escritas por ator e por comunidade; limita tentativas mesmo quando o codigo e invalido.
  PERFORM pg_advisory_xact_lock(hashtextextended('mp3c-actor:'||p_actor::text,0));
  -- Revalidacao apos esperar o lock. O estado financeiro continua sendo a fonte existente.
  SELECT * INTO p FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
  IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
  v_plan:=public.mp3c_plan(p_actor);
  IF v_plan IS NULL OR v_plan='free' THEN RETURN '{"ok":false,"code":"upgrade"}'::jsonb; END IF;
  v_admin := v_plan='essencial' OR p.can_admin;
  q_kind:=CASE WHEN p_op='join' THEN 'join' ELSE 'write' END;
  q_cap:=CASE WHEN p_op='join' THEN 10 ELSE 60 END;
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
  IF (SELECT count(*) FROM public.mp3c_communities WHERE owner_id=p_actor)>=1 THEN RETURN limited; END IF;
  INSERT INTO public.mp3c_communities(owner_id,name,description,segment) VALUES(p_actor,p_data->>'name',COALESCE(p_data->>'description',''),p_data->>'segment') RETURNING id INTO cid;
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
 SELECT * INTO m FROM public.mp3c_members WHERE community_id=cid AND user_id=p_actor;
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
 v_manage := v_owner OR m.role='moderator';
 IF p_op='detail' THEN
  result:=jsonb_build_object('ok',true,'id',cid,'name',c.name,'description',c.description,'segment',c.segment,'role',m.role,'owner',v_owner,'manage',v_manage,
    'categories',COALESCE((SELECT jsonb_agg(x ORDER BY x.name) FROM (SELECT id,name FROM public.mp3c_categories WHERE community_id=cid ORDER BY name LIMIT 20) x),'[]'::jsonb),
    'materials',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT id,category_id,kind,title,body,url,created_at,updated_at FROM public.mp3c_materials WHERE community_id=cid AND state='active' ORDER BY created_at DESC LIMIT 100) x),'[]'::jsonb));
  IF v_owner THEN
   result:=result||jsonb_build_object('members',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT m2.id,m2.role,m2.state,m2.created_at,COALESCE(p2.nome_negocio,'') AS name, COALESCE(public.mp3c_plan(m2.user_id) IN ('minipage','agenda','loja','essencial'),false) AS eligible FROM public.mp3c_members m2 LEFT JOIN public.perfis p2 ON p2.user_id=m2.user_id WHERE m2.community_id=cid ORDER BY m2.created_at DESC LIMIT 200) x),'[]'::jsonb),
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
   IF new_state='active' AND NOT COALESCE(public.mp3c_plan(target.user_id) IN ('minipage','agenda','loja','essencial') AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=target.user_id AND enabled),false) THEN RETURN denied; END IF;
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
REVOKE ALL ON FUNCTION public.mp3c_command(uuid,text,jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mp3c_command(uuid,text,jsonb) TO service_role;
-- Falha a instalacao se algum papel de cliente retiver acesso direto ou EXECUTE.
DO $check$
DECLARE t text; r text; priv text;
BEGIN
 FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  FOREACH t IN ARRAY ARRAY['mp3c_pilot','mp3c_communities','mp3c_members','mp3c_categories','mp3c_materials','mp3c_invites','mp3c_reports','mp3c_audit','mp3c_quota'] LOOP
   IF EXISTS(SELECT 1 FROM pg_catalog.pg_policies WHERE schemaname='public' AND tablename=t) THEN RAISE EXCEPTION 'Policy inesperada: %',t; END IF;
   IF has_any_column_privilege(r,'public.'||t,'SELECT, INSERT, UPDATE, REFERENCES') THEN RAISE EXCEPTION 'Grant coluna inesperado: % %',r,t; END IF;
   FOREACH priv IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
    IF has_table_privilege(r,'public.'||t,priv) THEN RAISE EXCEPTION 'Grant inesperado: % % %',r,t,priv; END IF;
   END LOOP;
  END LOOP;
 END LOOP;
 FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
  IF has_function_privilege(r,'public.mp3c_command(uuid,text,jsonb)','EXECUTE') OR has_function_privilege(r,'public.mp3c_plan(uuid)','EXECUTE') OR has_function_privilege(r,'public.mp3c_notify(uuid,text)','EXECUTE') THEN RAISE EXCEPTION 'RPC exposto: %',r; END IF;
 END LOOP;
 IF NOT has_function_privilege('service_role','public.mp3c_command(uuid,text,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'RPC servidor indisponivel'; END IF;
END $check$;
COMMIT;
