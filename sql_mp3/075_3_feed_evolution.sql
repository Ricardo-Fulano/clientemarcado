-- B75.3: apply entire file; preserves B75.2; no public rollout.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $guard$ DECLARE h text; BEGIN
 SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) INTO h FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp3f_command(uuid,text,jsonb)');
 IF h IS NULL OR h NOT IN ('b9aa0bc6dcbf28488b339ee564ad72a1','d2fa39e379757008f964f1ec4e25e6af') THEN RAISE EXCEPTION 'Funcao divergente mp3f_command: %',h; END IF;
END $guard$;
ALTER TABLE public.mp3f_posts ADD COLUMN IF NOT EXISTS video_url text;
DO $guard$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp3f_posts'::regclass AND conname='mp3f_video_safe_753') THEN ALTER TABLE public.mp3f_posts ADD CONSTRAINT mp3f_video_safe_753 CHECK (video_url IS NULL OR (community_id IS NULL AND video_url ~ '^(https://www[.]youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}|https://vimeo[.]com/[0-9]{1,12})$')); END IF; END $guard$;
CREATE OR REPLACE FUNCTION public.mp3f_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
 c uuid; cat uuid; pid uuid; target uuid; p public.mp3f_posts%ROWTYPE; cm public.mp3f_comments%ROWTYPE; rep public.mp3f_reports%ROWTYPE; mgr boolean; q text; typ text; ttl text; txt text; opt jsonb; pg int; n int; cap int; quota text; items jsonb; vote_choice int; why text; decision text; own boolean; video text;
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
   SELECT x.id,x.kind,x.title,x.body,x.options,x.state,x.created_at,x.author=p_actor AS own,catg.name AS category, x.discoverable,x.video_url, EXISTS(SELECT 1 FROM public.mp3f_reactions rr WHERE rr.post_id=x.id AND rr.actor=p_actor AND rr.kind='like') AS liked, EXISTS(SELECT 1 FROM public.mp3f_reactions rr WHERE rr.post_id=x.id AND rr.actor=p_actor AND rr.kind='save') AS saved,
   CASE WHEN c IS NULL AND v.slug ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' THEN v.slug ELSE NULL END AS slug,left(COALESCE(NULLIF(v.nome_negocio,''),v.slug,''),120) AS name,
   (SELECT count(*) FROM public.mp3f_comments k WHERE k.post_id=x.id AND NOT k.removed AND public.mp3f_eligible(k.author,c) AND NOT public.mp3f_blocked(p_actor,k.author) AND (c IS NOT NULL OR EXISTS(SELECT 1 FROM public.mp3e_profiles ep WHERE ep.user_id=k.author AND ep.visible AND NOT ep.suspended))) AS comments,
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
  video:=NULLIF(p_data->>'videoUrl',''); IF video IS NOT NULL AND (c IS NOT NULL OR video !~ '^(https://www[.]youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}|https://vimeo[.]com/[0-9]{1,12})$') THEN RETURN invalid; END IF;
  INSERT INTO public.mp3f_posts(author,community_id,category_id,kind,title,body,options,state,discoverable,video_url) VALUES(p_actor,c,cat,typ,ttl,txt,opt,CASE WHEN c IS NULL THEN 'pending' ELSE 'active' END,c IS NULL AND COALESCE(p_data->'discoverable'='true'::jsonb,false),video) RETURNING id INTO pid;
  RETURN jsonb_build_object('ok',true,'id',pid);
 END IF;
 IF p_op='queue' THEN
  IF NOT mgr THEN RETURN denied; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.created_at,s.id),'[]'::jsonb) INTO items FROM (
   SELECT x.id,x.title,x.body,x.kind,x.state,x.created_at,NULL::uuid AS report_id,NULL::uuid AS comment_id,NULL::text AS reason,x.video_url FROM public.mp3f_posts x WHERE c IS NULL AND x.community_id IS NULL AND x.state='pending'
   UNION ALL SELECT x.id,x.title,CASE WHEN r.comment_id IS NULL THEN x.body ELSE COALESCE(k.body,'') END,x.kind,x.state,r.created_at,r.id,r.comment_id,r.reason,x.video_url FROM public.mp3f_reports r JOIN public.mp3f_posts x ON x.id=r.post_id LEFT JOIN public.mp3f_comments k ON k.id=r.comment_id AND k.post_id=x.id WHERE x.community_id IS NOT DISTINCT FROM c AND NOT r.resolved AND x.state<>'removed' AND (r.comment_id IS NULL OR NOT k.removed)
   ORDER BY created_at,id LIMIT 11 OFFSET pg*10
  ) s; RETURN jsonb_build_object('ok',true,'items',CASE WHEN jsonb_array_length(items)>10 THEN items-10 ELSE items END,'more',jsonb_array_length(items)>10 AND pg<49);
 END IF;
 IF COALESCE(p_data->>'id','') !~ '^[0-9a-fA-F-]{36}$' THEN RETURN invalid; END IF; pid:=(p_data->>'id')::uuid;
 SELECT * INTO p FROM public.mp3f_posts WHERE id=pid AND community_id IS NOT DISTINCT FROM c; IF NOT FOUND THEN RETURN denied; END IF; own:=p.author=p_actor;
 IF p_op='decide' THEN
  IF NOT mgr THEN RETURN denied; END IF; decision:=COALESCE(p_data->>'decision','');
  IF COALESCE(p_data->>'reportId','')<>'' THEN
   SELECT * INTO rep FROM public.mp3f_reports WHERE id=(p_data->>'reportId')::uuid AND post_id=pid AND NOT resolved; IF NOT FOUND OR decision NOT IN ('dismiss','remove') THEN RETURN invalid; END IF;
   IF decision='remove' THEN IF rep.comment_id IS NULL THEN UPDATE public.mp3f_posts SET state='removed',video_url=NULL,body='',options=CASE WHEN kind='poll' THEN '["—","—"]'::jsonb ELSE '[]'::jsonb END,title='—' WHERE id=pid; UPDATE public.mp3f_comments SET removed=true,body='—' WHERE post_id=pid; DELETE FROM public.mp3f_votes WHERE post_id=pid; UPDATE public.mp3f_reports SET resolved=true WHERE post_id=pid; ELSE UPDATE public.mp3f_comments SET removed=true,body='—' WHERE id=rep.comment_id AND post_id=pid; UPDATE public.mp3f_reports SET resolved=true WHERE comment_id=rep.comment_id; END IF; END IF;
   UPDATE public.mp3f_reports SET resolved=true WHERE id=rep.id; target:=rep.id;
  ELSE
   IF c IS NOT NULL OR p.state<>'pending' OR decision NOT IN ('approve','reject') THEN RETURN invalid; END IF; IF own THEN RETURN denied; END IF;
   IF decision='approve' AND (NOT public.mp3f_eligible(p.author,NULL) OR NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p.author AND visible AND NOT suspended)) THEN RETURN denied; END IF;
   UPDATE public.mp3f_posts SET state=CASE WHEN decision='approve' THEN 'active' ELSE 'rejected' END WHERE id=pid; target:=pid;
  END IF;
  INSERT INTO public.mp3f_audit(actor,community_id,target,action) VALUES(p_actor,c,target,decision); RETURN '{"ok":true}';
 END IF;
 IF p_op='remove' THEN IF NOT (own OR mgr) THEN RETURN denied; END IF; UPDATE public.mp3f_posts SET state='removed',video_url=NULL,title='—',body='',options=CASE WHEN kind='poll' THEN '["—","—"]'::jsonb ELSE '[]'::jsonb END WHERE id=pid; UPDATE public.mp3f_comments SET removed=true,body='—' WHERE post_id=pid; UPDATE public.mp3f_reports SET resolved=true WHERE post_id=pid; DELETE FROM public.mp3f_votes WHERE post_id=pid; INSERT INTO public.mp3f_audit(actor,community_id,target,action) VALUES(p_actor,c,pid,'remove'); RETURN '{"ok":true}'; END IF;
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
  -- Feed: somente perfil visível, elegível e com acesso ao post; denúncias pós-publicação.
  IF c IS NULL AND NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN denied; END IF; txt:=btrim(COALESCE(p_data->>'body','')); IF char_length(txt) NOT BETWEEN 1 AND 500 OR txt ~* '(https?://|www\.|[[:alnum:]_.%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,})' THEN RETURN invalid; END IF;
  INSERT INTO public.mp3f_comments(post_id,author,body) VALUES(pid,p_actor,txt); RETURN '{"ok":true}';
 END IF;
 IF p_op='vote' THEN IF p.kind<>'poll' OR c IS NULL OR COALESCE(p_data->>'choice','') !~ '^[0-3]$' THEN RETURN invalid; END IF; vote_choice:=(p_data->>'choice')::int; IF vote_choice>=jsonb_array_length(p.options) THEN RETURN invalid; END IF; INSERT INTO public.mp3f_votes(post_id,actor,choice) VALUES(pid,p_actor,vote_choice) ON CONFLICT(post_id,actor) DO UPDATE SET choice=EXCLUDED.choice; RETURN '{"ok":true}'; END IF;
 IF p_op='report' THEN
  why:=COALESCE(p_data->>'reason',''); IF why NOT IN ('spam','misleading','abuse','rights','other') THEN RETURN invalid; END IF;
  IF COALESCE(p_data->>'commentId','')<>'' THEN SELECT * INTO cm FROM public.mp3f_comments WHERE id=(p_data->>'commentId')::uuid AND post_id=pid AND NOT removed; IF NOT FOUND OR cm.author=p_actor OR NOT public.mp3f_eligible(cm.author,c) OR public.mp3f_blocked(p_actor,cm.author) OR (c IS NULL AND NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=cm.author AND visible AND NOT suspended)) THEN RETURN denied; END IF; target:=cm.id; ELSE IF own THEN RETURN denied; END IF; END IF;
  INSERT INTO public.mp3f_reports(post_id,comment_id,actor,reason) VALUES(pid,target,p_actor,why) ON CONFLICT DO NOTHING; RETURN '{"ok":true}';
 END IF;
 RETURN invalid;
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp3f_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3f_command(uuid,text,jsonb) TO service_role;
COMMIT;
