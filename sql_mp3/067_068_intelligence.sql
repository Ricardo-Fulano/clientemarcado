-- B67/B68: isolated pilot, no changes to existing billing, profiles or community privacy.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
CREATE TABLE IF NOT EXISTS public.mp3r_contributions (
 ref_id uuid NOT NULL REFERENCES public.mp3x_refs(id) ON DELETE CASCADE,
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 category text NOT NULL CHECK(category IN ('beauty','home','fashion','tech','sports','education','other')),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected','withdrawn')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(ref_id,actor_id)
);
CREATE INDEX IF NOT EXISTS mp3r_actor_idx ON public.mp3r_contributions(actor_id,state);
CREATE INDEX IF NOT EXISTS mp3r_review_idx ON public.mp3r_contributions(state,created_at);
-- Only operator-reviewed, independently licensed metadata. No individual URL, author or private community IDs.
CREATE TABLE IF NOT EXISTS public.mp3r_catalog (
 ref_id uuid PRIMARY KEY REFERENCES public.mp3x_refs(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 category text NOT NULL CHECK(category IN ('beauty','home','fashion','tech','sports','education','other')),
 state text NOT NULL DEFAULT 'hidden' CHECK(state IN ('approved','hidden')),
 reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mp3r_catalog_idx ON public.mp3r_catalog(state,reviewed_at DESC);
-- Counts personal actions only, not visitors, posts, purchases or commissions.
CREATE TABLE IF NOT EXISTS public.mp3r_actions (
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 link_id uuid NOT NULL REFERENCES public.mp3x_links(id) ON DELETE CASCADE,
 day date NOT NULL,
 kind text NOT NULL CHECK(kind IN ('copy','open','share')),
 channel text NOT NULL DEFAULT 'none' CHECK(channel IN ('none','native','WhatsApp','Telegram','Facebook','X','LinkedIn')),
 CHECK((kind='share' AND channel<>'none') OR (kind<>'share' AND channel='none')),
 PRIMARY KEY(actor_id,link_id,day,kind,channel)
);
CREATE TABLE IF NOT EXISTS public.mp3r_searches (
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 day date NOT NULL,
 amount integer NOT NULL CHECK(amount BETWEEN 1 AND 400),
 PRIMARY KEY(actor_id,day)
);
CREATE TABLE IF NOT EXISTS public.mp3r_budget (
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 day date NOT NULL,
 amount integer NOT NULL CHECK(amount BETWEEN 1 AND 400),
 PRIMARY KEY(actor_id,day)
);
DO $lock$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['mp3r_contributions','mp3r_catalog','mp3r_actions','mp3r_searches','mp3r_budget'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role',t);
 END LOOP;
END $lock$;
-- Pilot moderation is deliberately SQL-operator-only. No web role can approve global content.
CREATE OR REPLACE FUNCTION public.mp3r_review(p_ref uuid,p_actor uuid,p_approve boolean,p_title text,p_category text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
BEGIN
 IF p_approve IS NULL THEN RETURN false; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3r-review',0));
 IF p_approve THEN
  IF p_title IS NULL OR char_length(btrim(p_title)) NOT BETWEEN 1 AND 120 OR p_title ~ '[[:cntrl:]@]' OR p_title ~* '(https?://|www\.)' OR p_category IS NULL OR p_category NOT IN ('beauty','home','fashion','tech','sports','education','other') THEN RETURN false; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.mp3r_catalog WHERE ref_id=p_ref) AND (SELECT count(*) FROM public.mp3r_catalog)>=2000 THEN RETURN false; END IF;
 END IF;
 UPDATE public.mp3r_contributions SET state=CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END WHERE ref_id=p_ref AND actor_id=p_actor AND state='pending';
 IF NOT FOUND THEN RETURN false; END IF;
 IF p_approve THEN
  INSERT INTO public.mp3r_catalog(ref_id,title,category,state) VALUES(p_ref,btrim(p_title),p_category,'approved')
  ON CONFLICT(ref_id) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,state='approved',reviewed_at=now();
 END IF;
 RETURN true;
END $fn$;
REVOKE ALL ON FUNCTION public.mp3r_review(uuid,uuid,boolean,text,text) FROM PUBLIC, anon, authenticated, service_role;
-- Every visible product must have current, explicit, reviewed opt-in. No private suggestions enter this view.
CREATE OR REPLACE FUNCTION public.mp3r_visible(p_ref uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $fn$
 SELECT EXISTS(SELECT 1 FROM public.mp3r_catalog c JOIN public.mp3r_contributions s ON s.ref_id=c.ref_id
 WHERE c.ref_id=p_ref AND c.state='approved' AND s.state='approved');
$fn$;
REVOKE ALL ON FUNCTION public.mp3r_visible(uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp3r_command(p_actor uuid,p_op text,p_data jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE
 plan text; adv boolean; lid uuid; rid uuid; vl public.mp3x_links%ROWTYPE; vr public.mp3x_refs%ROWTYPE; vc public.mp3r_catalog%ROWTYPE;
 titletext text; cat text; q text; nation text; market text; sortmode text; n int; page_num int; today date; result jsonb;
 denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
BEGIN
 IF p_actor IS NULL OR p_op IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 IF p_op NOT IN ('metrics','discover','mine','recommend','withdraw','action','adopt') THEN RETURN invalid; END IF;
 IF p_op='withdraw' THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
  rid:=(p_data->>'ref')::uuid;
  UPDATE public.mp3r_contributions SET state='withdrawn',title='-' WHERE actor_id=p_actor AND ref_id=rid AND state<>'withdrawn';
  IF NOT FOUND THEN RETURN denied; END IF;
  RETURN '{"ok":true}';
 END IF;
 IF p_op IN ('recommend','action','adopt','metrics','mine','discover') THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
  PERFORM 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
  IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled) THEN RETURN denied; END IF;
 END IF;
 plan:=public.mp3c_plan(p_actor);
 IF plan IS NULL OR plan NOT IN ('loja','essencial') THEN RETURN '{"ok":false,"code":"upgrade"}'; END IF;
 adv:=plan='essencial'; today:=(now() AT TIME ZONE 'UTC')::date;
 -- Durable daily budget, independent of Vercel instances. Never charge a withdrawal.
 DELETE FROM public.mp3r_budget WHERE actor_id=p_actor AND day<today-7;
 INSERT INTO public.mp3r_budget(actor_id,day,amount) VALUES(p_actor,today,1)
 ON CONFLICT(actor_id,day) DO UPDATE SET amount=mp3r_budget.amount+1 WHERE mp3r_budget.amount<400 RETURNING amount INTO n;
 IF NOT FOUND THEN RETURN limited; END IF;
 IF p_op='metrics' THEN
  SELECT jsonb_build_object('ok',true,'advanced',adv,'active',count(*) FILTER(WHERE state='active'),'archived',count(*) FILTER(WHERE state='archived'),'campaigns',count(*) FILTER(WHERE campaign_item_id IS NOT NULL AND state='active')) INTO result FROM public.mp3x_links WHERE owner_id=p_actor;
  RETURN result||jsonb_build_object('collections',(SELECT count(*) FROM public.mp3x_collections WHERE owner_id=p_actor),
   'actions',(SELECT jsonb_build_object('copy',count(*) FILTER(WHERE kind='copy'),'open',count(*) FILTER(WHERE kind='open'),'share',count(*) FILTER(WHERE kind='share')) FROM public.mp3r_actions WHERE actor_id=p_actor AND day>=today-29 AND day<=today),
   'searches',(SELECT COALESCE(sum(amount),0) FROM public.mp3r_searches WHERE actor_id=p_actor AND day>=today-29 AND day<=today),
   'channels',CASE WHEN adv THEN (SELECT COALESCE(jsonb_agg(x),'[]'::jsonb) FROM (SELECT channel,count(*) AS total FROM public.mp3r_actions WHERE actor_id=p_actor AND kind='share' AND day>=today-29 AND day<=today GROUP BY channel ORDER BY total DESC,channel) x) ELSE '[]'::jsonb END,
   'catalogClicks',(SELECT count(*) FROM (SELECT 1 FROM public.mini_page_eventos e WHERE e.user_id=p_actor AND e.tipo_evento='catalogo_click' AND e.created_at>=((today-29)::timestamp AT TIME ZONE 'UTC') AND e.created_at<((today+1)::timestamp AT TIME ZONE 'UTC') AND EXISTS(SELECT 1 FROM public.mp3x_links x WHERE x.owner_id=p_actor AND x.catalog_item_id::text=e.item_id::text) LIMIT 10001) k),
   'markets',CASE WHEN adv THEN (SELECT COALESCE(jsonb_agg(x),'[]'::jsonb) FROM (SELECT marketplace,count(*) AS total FROM public.mp3x_links WHERE owner_id=p_actor AND state='active' GROUP BY marketplace ORDER BY total DESC,marketplace) x) ELSE '[]'::jsonb END);
 END IF;
 IF p_op='mine' THEN
  RETURN jsonb_build_object('ok',true,'items',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT s.ref_id,s.title,s.category,s.state,s.created_at,r.marketplace,r.country FROM public.mp3r_contributions s JOIN public.mp3x_refs r ON r.id=s.ref_id WHERE s.actor_id=p_actor ORDER BY s.created_at DESC LIMIT 100) x),'[]'::jsonb));
 END IF;
 IF p_op='discover' THEN
  q:=COALESCE(p_data->>'q',''); nation:=COALESCE(p_data->>'country',''); market:=COALESCE(p_data->>'market',''); cat:=COALESCE(p_data->>'category',''); sortmode:=COALESCE(p_data->>'sort','recent'); page_num:=COALESCE((p_data->>'page')::int,0);
  IF char_length(q)>80 OR page_num NOT BETWEEN 0 AND 99 OR nation !~ '^([A-Z]{2})?$' OR market NOT IN ('','shopee','amazon','mercadolivre','aliexpress','tiktok') OR cat NOT IN ('','beauty','home','fashion','tech','sports','education','other') OR sortmode NOT IN ('recent','recommended','personal') OR (sortmode='personal' AND NOT adv) THEN RETURN invalid; END IF;
  IF q<>'' AND page_num=0 THEN
   DELETE FROM public.mp3r_searches WHERE actor_id=p_actor AND day<today-89;
   INSERT INTO public.mp3r_searches(actor_id,day,amount) VALUES(p_actor,today,1)
   ON CONFLICT(actor_id,day) DO UPDATE SET amount=mp3r_searches.amount+1 WHERE mp3r_searches.amount<400;
  END IF;
  -- Fixed 30 complete/partial UTC dates. Distinct explicit contributors, coarse bands, no exact small counts.
  -- Never aggregate private libraries, community membership, clicks or earnings for shared rankings.
  RETURN (WITH eligible_catalog AS (
   SELECT c.ref_id,c.title,c.category,c.reviewed_at,r.marketplace,r.country,r.external_id
   FROM public.mp3r_catalog c JOIN public.mp3x_refs r ON r.id=c.ref_id
   WHERE c.state='approved' AND public.mp3r_visible(c.ref_id)
   AND (nation='' OR r.country=nation) AND (market='' OR r.marketplace=market) AND (cat='' OR c.category=cat)
   AND (q='' OR strpos(lower(c.title),lower(q))>0 OR r.external_id=q)
  ), bands AS (
   SELECT s.ref_id,CASE WHEN count(*)>=20 THEN 20 WHEN count(*)>=10 THEN 10 WHEN count(*)>=5 THEN 5 ELSE NULL END AS band
   FROM public.mp3r_contributions s JOIN eligible_catalog e ON e.ref_id=s.ref_id
   JOIN public.mp3c_pilot p ON p.user_id=s.actor_id AND p.enabled
   WHERE s.state='approved' AND s.created_at>=((today-29)::timestamp AT TIME ZONE 'UTC') AND s.created_at<((today+1)::timestamp AT TIME ZONE 'UTC')
   AND public.mp3c_plan(s.actor_id) IN ('loja','essencial') GROUP BY s.ref_id
  ), affinity AS (SELECT marketplace FROM public.mp3x_links WHERE owner_id=p_actor AND state='active' GROUP BY marketplace),
  ranked AS (SELECT e.*,b.band,CASE WHEN sortmode='personal' AND EXISTS(SELECT 1 FROM affinity a WHERE a.marketplace=e.marketplace) THEN 1 ELSE 0 END AS affinity_score
   FROM eligible_catalog e LEFT JOIN bands b USING(ref_id)),
  sliced AS (SELECT ref_id,title,category,marketplace,country,external_id,band,reviewed_at,
   row_number() OVER(ORDER BY affinity_score DESC,CASE WHEN sortmode IN ('personal','recommended') THEN COALESCE(band,0) ELSE 0 END DESC,reviewed_at DESC,ref_id) AS pos FROM ranked)
  SELECT jsonb_build_object('ok',true,'advanced',adv,'items',COALESCE(jsonb_agg(to_jsonb(s)-'pos' ORDER BY s.pos),'[]'::jsonb),'more',(SELECT count(*) FROM sliced)>(page_num+1)*20)
  FROM sliced s WHERE pos>page_num*20 AND pos<=(page_num+1)*20);
 END IF;
 -- Mutations: fixed quotas, no user-supplied actor, no global publishing API.
 IF p_op='action' THEN
  lid:=(p_data->>'id')::uuid;
  IF NOT EXISTS(SELECT 1 FROM public.mp3x_links WHERE id=lid AND owner_id=p_actor AND state='active') OR COALESCE(p_data->>'kind','') NOT IN ('copy','open','share') THEN RETURN denied; END IF;
  DELETE FROM public.mp3r_actions WHERE actor_id=p_actor AND day<today-89;
  IF (p_data->>'kind'='share' AND COALESCE(p_data->>'channel','') NOT IN ('native','WhatsApp','Telegram','Facebook','X','LinkedIn')) OR (p_data->>'kind'<>'share' AND COALESCE(p_data->>'channel','none')<>'none') THEN RETURN invalid; END IF;
  INSERT INTO public.mp3r_actions(actor_id,link_id,day,kind,channel) VALUES(p_actor,lid,today,p_data->>'kind',COALESCE(p_data->>'channel','none')) ON CONFLICT DO NOTHING;
  RETURN '{"ok":true}';
 END IF;
 -- Existing commerce RPC controls library size, ownership and write quota for adoption.
 IF p_op='adopt' THEN
  rid:=(p_data->>'ref')::uuid;
  SELECT * INTO vc FROM public.mp3r_catalog WHERE ref_id=rid AND state='approved' FOR SHARE;
  IF NOT FOUND OR NOT public.mp3r_visible(rid) THEN RETURN denied; END IF;
  SELECT * INTO vr FROM public.mp3x_refs WHERE id=rid;
  IF vr.marketplace IS DISTINCT FROM p_data->>'market' OR vr.external_id IS DISTINCT FROM p_data->>'externalId' OR p_data->>'url' IS NULL OR ((p_data->>'urlCountry') IS NOT NULL AND vr.country IS DISTINCT FROM p_data->>'urlCountry') THEN RETURN invalid; END IF;
  IF EXISTS(SELECT 1 FROM public.mp3x_links WHERE owner_id=p_actor AND ref_id=rid AND state='active') THEN RETURN '{"ok":false,"code":"duplicate"}'; END IF;
  RETURN public.mp3x_command(p_actor,'save',jsonb_build_object('id',NULL,'collection',NULL,'catalog',NULL,'campaignItem',NULL,'title',vc.title,'body','','country',vr.country,'market',vr.marketplace,'externalId',vr.external_id,'url',p_data->>'url'));
 END IF;
 IF p_op='recommend' THEN
  lid:=(p_data->>'id')::uuid; titletext:=btrim(p_data->>'title'); cat:=p_data->>'category';
  IF titletext IS NULL OR char_length(titletext) NOT BETWEEN 1 AND 120 OR titletext ~ '[[:cntrl:]@]' OR titletext ~* '(https?://|www\.)' OR cat IS NULL OR cat NOT IN ('beauty','home','fashion','tech','sports','education','other') THEN RETURN invalid; END IF;
  SELECT * INTO vl FROM public.mp3x_links WHERE id=lid AND owner_id=p_actor AND state='active' FOR SHARE;
  IF NOT FOUND OR vl.ref_id IS NULL THEN RETURN invalid; END IF;
  IF EXISTS(SELECT 1 FROM public.mp3r_contributions WHERE actor_id=p_actor AND ref_id=vl.ref_id AND state IN ('pending','approved','rejected')) THEN RETURN '{"ok":false,"code":"duplicate"}'; END IF;
  IF (SELECT count(*) FROM public.mp3r_contributions WHERE actor_id=p_actor)>=100 AND NOT EXISTS(SELECT 1 FROM public.mp3r_contributions WHERE actor_id=p_actor AND ref_id=vl.ref_id) THEN RETURN limited; END IF;
  IF (SELECT count(*) FROM public.mp3r_contributions WHERE actor_id=p_actor AND created_at>=(today::timestamp AT TIME ZONE 'UTC'))>=10 THEN RETURN limited; END IF;
  DELETE FROM public.mp3c_quota WHERE actor_id=p_actor AND day<today-30;
  INSERT INTO public.mp3c_quota(actor_id,day,kind,amount) VALUES(p_actor,today,'write',1)
  ON CONFLICT(actor_id,day,kind) DO UPDATE SET amount=mp3c_quota.amount+1 WHERE mp3c_quota.amount<60 RETURNING amount INTO n;
  IF NOT FOUND THEN RETURN limited; END IF;
  INSERT INTO public.mp3r_contributions(ref_id,actor_id,title,category) VALUES(vl.ref_id,p_actor,titletext,cat)
  ON CONFLICT(ref_id,actor_id) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,state='pending',created_at=now() WHERE mp3r_contributions.state='withdrawn';
  RETURN '{"ok":true}';
 END IF;
 RETURN invalid;
EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range OR check_violation OR not_null_violation OR foreign_key_violation THEN RETURN invalid;
END $fn$;
REVOKE ALL ON FUNCTION public.mp3r_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3r_command(uuid,text,jsonb) TO service_role;
COMMIT;
