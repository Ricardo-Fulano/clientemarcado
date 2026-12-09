-- B73–75: piloto fechado; nenhuma alteração em faturamento ou páginas públicas.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
CREATE TABLE IF NOT EXISTS public.mp3f_posts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 community_id uuid REFERENCES public.mp3c_communities(id) ON DELETE CASCADE, category_id uuid,
 kind text NOT NULL CHECK(kind IN ('discussion','question','poll','product','event','service','release','campaign','update')),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120), body text NOT NULL CHECK(char_length(body)<=1500),
 options jsonb NOT NULL DEFAULT '[]'::jsonb, state text NOT NULL CHECK(state IN ('pending','active','removed','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(community_id,category_id) REFERENCES public.mp3c_categories(community_id,id),
 CHECK((community_id IS NULL AND category_id IS NULL AND kind IN ('product','event','service','release','campaign','update')) OR (community_id IS NOT NULL AND kind IN ('discussion','question','poll'))),
 CHECK(jsonb_typeof(options)='array' AND (CASE WHEN kind='poll' THEN jsonb_array_length(options) BETWEEN 2 AND 4 ELSE jsonb_array_length(options)=0 END))
);
CREATE INDEX IF NOT EXISTS mp3f_posts_scope ON public.mp3f_posts(community_id,state,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS mp3f_posts_author ON public.mp3f_posts(author,created_at DESC);
CREATE TABLE IF NOT EXISTS public.mp3f_comments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), post_id uuid NOT NULL REFERENCES public.mp3f_posts(id) ON DELETE CASCADE, author uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 500), removed boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS mp3f_comments_post ON public.mp3f_comments(post_id,created_at,id) WHERE NOT removed;
CREATE TABLE IF NOT EXISTS public.mp3f_votes(post_id uuid NOT NULL REFERENCES public.mp3f_posts(id) ON DELETE CASCADE, actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, choice int NOT NULL CHECK(choice BETWEEN 0 AND 3), PRIMARY KEY(post_id,actor));
CREATE TABLE IF NOT EXISTS public.mp3f_reports(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), post_id uuid NOT NULL REFERENCES public.mp3f_posts(id) ON DELETE CASCADE, comment_id uuid REFERENCES public.mp3f_comments(id) ON DELETE CASCADE, actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, reason text NOT NULL CHECK(reason IN ('spam','misleading','abuse','rights','other')), resolved boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS mp3f_report_once ON public.mp3f_reports(post_id,actor) WHERE comment_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS mp3f_comment_report_once ON public.mp3f_reports(comment_id,actor) WHERE comment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS mp3f_reports_open ON public.mp3f_reports(post_id,created_at) WHERE NOT resolved;
CREATE TABLE IF NOT EXISTS public.mp3f_audit(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid REFERENCES auth.users(id) ON DELETE SET NULL, community_id uuid REFERENCES public.mp3c_communities(id) ON DELETE CASCADE, target uuid NOT NULL, action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.mp3f_budget(actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, day date NOT NULL, kind text NOT NULL, amount int NOT NULL CHECK(amount>0), PRIMARY KEY(actor,day,kind));
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['mp3f_posts','mp3f_comments','mp3f_votes','mp3f_reports','mp3f_audit','mp3f_budget'] LOOP EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t); EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC,anon,authenticated,service_role',t); END LOOP; END $$;
CREATE OR REPLACE FUNCTION public.mp3f_eligible(a uuid,c uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(public.mp3c_plan(a) IS NOT NULL AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=a AND enabled) AND (c IS NULL OR (public.mp3c_plan(a) IN ('minipage','agenda','loja','essencial') AND EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=c AND user_id=a AND state='active'))),false)
$$;
CREATE OR REPLACE FUNCTION public.mp3f_blocked(a uuid,b uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT EXISTS(SELECT 1 FROM public.mp3e_blocks WHERE (actor=a AND target=b) OR (actor=b AND target=a)) $$;
CREATE OR REPLACE FUNCTION public.mp3f_can_read(a uuid,p public.mp3f_posts) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.mp3f_eligible(a,p.community_id) AND public.mp3f_eligible(p.author,p.community_id) AND NOT public.mp3f_blocked(a,p.author) AND (CASE WHEN p.community_id IS NOT NULL THEN p.state='active' ELSE (p.author=a AND p.state IN ('pending','active','rejected')) OR (p.state='active' AND EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p.author AND visible AND NOT suspended) AND EXISTS(SELECT 1 FROM public.mp3e_edges WHERE actor=a AND target=p.author AND kind='follow')) END)
$$;
CREATE OR REPLACE FUNCTION public.mp3f_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
 c uuid; cat uuid; pid uuid; target uuid; p public.mp3f_posts%ROWTYPE; cm public.mp3f_comments%ROWTYPE; rep public.mp3f_reports%ROWTYPE; mgr boolean; q text; typ text; ttl text; txt text; opt jsonb; pg int; n int; cap int; quota text; items jsonb; vote_choice int; why text; decision text; own boolean;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 IF p_op NOT IN ('availability','list','create','comments','comment','vote','report','remove','removeComment','queue','decide') OR p_op IS NULL THEN RETURN invalid; END IF;
 IF COALESCE(p_data->>'community','')<>'' THEN IF (p_data->>'community') !~ '^[0-9a-fA-F-]{36}$' THEN RETURN invalid; END IF; c:=(p_data->>'community')::uuid; END IF;
 IF NOT public.mp3f_eligible(p_actor,c) THEN IF p_op='availability' THEN RETURN '{"ok":true,"available":false}'; END IF; RETURN denied; END IF;
 mgr:=CASE WHEN c IS NULL THEN EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled AND can_admin) ELSE EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=c AND user_id=p_actor AND state='active' AND role IN ('owner','moderator')) END;
 IF p_op='availability' THEN RETURN jsonb_build_object('ok',true,'available',true,'manager',mgr); END IF;
 IF p_op IN ('create','comment','vote','report','remove','removeComment','decide') THEN PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0)); IF c IS NOT NULL THEN PERFORM 1 FROM public.mp3c_communities WHERE id=c FOR UPDATE; END IF; IF NOT public.mp3f_eligible(p_actor,c) THEN RETURN denied; END IF; mgr:=CASE WHEN c IS NULL THEN EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled AND can_admin) ELSE EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=c AND user_id=p_actor AND state='active' AND role IN ('owner','moderator')) END; END IF;
 quota:=CASE WHEN p_op='create' THEN 'post' WHEN p_op IN ('comment','vote','report') THEN p_op ELSE 'read' END;
 cap:=CASE quota WHEN 'post' THEN 10 WHEN 'comment' THEN 50 WHEN 'vote' THEN 50 WHEN 'report' THEN 20 ELSE 300 END;
 IF p_op NOT IN ('remove','removeComment','decide') THEN
 DELETE FROM public.mp3f_budget WHERE actor=p_actor AND day<(now() AT TIME ZONE 'UTC')::date;
 INSERT INTO public.mp3f_budget(actor,day,kind,amount) VALUES(p_actor,(now() AT TIME ZONE 'UTC')::date,quota,1) ON CONFLICT(actor,day,kind) DO UPDATE SET amount=public.mp3f_budget.amount+1 WHERE public.mp3f_budget.amount<cap RETURNING amount INTO n;
 IF n IS NULL THEN RETURN limited; END IF; END IF;
 IF p_op IN ('list','comments','queue') THEN IF COALESCE(p_data->>'page','0') !~ '^[0-9]{1,2}$' THEN RETURN invalid; END IF; pg:=COALESCE(p_data->>'page','0')::int; IF pg>49 THEN RETURN invalid; END IF; END IF;
 IF p_op='list' THEN
  q:=btrim(COALESCE(p_data->>'q','')); typ:=COALESCE(p_data->>'kind',''); IF char_length(q)>80 OR typ NOT IN ('','discussion','question','poll','product','event','service','release','campaign','update') THEN RETURN invalid; END IF;
  IF COALESCE(p_data->>'category','')<>'' THEN cat:=(p_data->>'category')::uuid; END IF;
  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.created_at DESC,s.id DESC),'[]'::jsonb) INTO items FROM (
   SELECT x.id,x.kind,x.title,x.body,x.options,x.state,x.created_at,x.author=p_actor AS own,catg.name AS category,
   CASE WHEN c IS NULL AND v.slug ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' THEN v.slug ELSE NULL END AS slug,left(COALESCE(NULLIF(v.nome_negocio,''),v.slug,''),120) AS name,
   (SELECT count(*) FROM public.mp3f_comments k WHERE k.post_id=x.id AND NOT k.removed AND public.mp3f_eligible(k.author,c) AND NOT public.mp3f_blocked(p_actor,k.author)) AS comments,
   (SELECT vv.choice FROM public.mp3f_votes vv WHERE vv.post_id=x.id AND vv.actor=p_actor) AS voted,
   CASE WHEN x.kind='poll' THEN (SELECT COALESCE(jsonb_agg(z.total ORDER BY z.i),'[]'::jsonb) FROM (SELECT i,(SELECT count(*) FROM public.mp3f_votes w WHERE w.post_id=x.id AND w.choice=i AND public.mp3f_eligible(w.actor,c) AND NOT public.mp3f_blocked(p_actor,w.actor)) AS total FROM generate_series(0,jsonb_array_length(x.options)-1) i) z) ELSE '[]'::jsonb END AS totals
   FROM public.mp3f_posts x LEFT JOIN public.perfis_publicos v ON v.user_id=x.author LEFT JOIN public.mp3c_categories catg ON catg.id=x.category_id AND catg.community_id=x.community_id
   WHERE x.community_id IS NOT DISTINCT FROM c AND public.mp3f_can_read(p_actor,x) AND (q='' OR strpos(lower(x.title||' '||x.body),lower(q))>0) AND (typ='' OR x.kind=typ) AND (cat IS NULL OR x.category_id=cat) ORDER BY x.created_at DESC,x.id DESC LIMIT 11 OFFSET pg*10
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
  INSERT INTO public.mp3f_posts(author,community_id,category_id,kind,title,body,options,state) VALUES(p_actor,c,cat,typ,ttl,txt,opt,CASE WHEN c IS NULL THEN 'pending' ELSE 'active' END) RETURNING id INTO pid;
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
REVOKE ALL ON FUNCTION public.mp3f_eligible(uuid,uuid),public.mp3f_blocked(uuid,uuid),public.mp3f_can_read(uuid,public.mp3f_posts),public.mp3f_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3f_command(uuid,text,jsonb) TO service_role;
COMMIT;
