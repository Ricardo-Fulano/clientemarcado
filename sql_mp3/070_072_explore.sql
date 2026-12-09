-- B70–72: opt-in professional discovery. No changes to billing or legacy public pages.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
CREATE TABLE IF NOT EXISTS public.mp3e_profiles(
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 visible boolean NOT NULL DEFAULT false,
 suspended boolean NOT NULL DEFAULT false,
 segment text NOT NULL DEFAULT '' CHECK(segment IN ('','beauty','home','fashion','tech','education','music','services','other')),
 role text NOT NULL DEFAULT '' CHECK(role IN ('','creator','affiliate','mentor','business','professional')),
 country text NOT NULL DEFAULT '' CHECK(country ~ '^([A-Z]{2})?$'),
 language text NOT NULL DEFAULT '' CHECK(language IN ('','pt-BR','en-US','es-ES','fr-FR','de-DE','it-IT')),
 recognition boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mp3e_profiles_visible ON public.mp3e_profiles(segment,country,language,user_id) WHERE visible AND NOT suspended;
CREATE TABLE IF NOT EXISTS public.mp3e_edges(
 actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 target uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('follow','save')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(actor,target,kind), CHECK(actor<>target)
);
CREATE INDEX IF NOT EXISTS mp3e_edges_target ON public.mp3e_edges(target,kind,actor);
CREATE TABLE IF NOT EXISTS public.mp3e_blocks(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 target uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(actor,target), CHECK(actor<>target)
);
CREATE INDEX IF NOT EXISTS mp3e_blocks_target ON public.mp3e_blocks(target,actor);
CREATE TABLE IF NOT EXISTS public.mp3e_reports(
 actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 target uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 reason text NOT NULL CHECK(reason IN ('spam','misleading','abuse','other')),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(actor,target), CHECK(actor<>target)
);
CREATE TABLE IF NOT EXISTS public.mp3e_budget(
 actor uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 day date NOT NULL, amount integer NOT NULL CHECK(amount BETWEEN 1 AND 300), PRIMARY KEY(actor,day)
);
-- Shared anonymous-read circuit breaker, no IP or tracking identifier stored.
CREATE TABLE IF NOT EXISTS public.mp3e_public_budget(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), minute timestamptz NOT NULL, amount integer NOT NULL CHECK(amount BETWEEN 1 AND 300)
);
DO $fn$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['mp3e_profiles','mp3e_edges','mp3e_blocks','mp3e_reports','mp3e_budget','mp3e_public_budget'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC,anon,authenticated,service_role',t);
 END LOOP;
END $fn$;
CREATE OR REPLACE FUNCTION public.mp3e_command(p_actor uuid,p_op text,p_data jsonb,p_public boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE
 invalid constant jsonb := '{"ok":false,"code":"invalid"}'; denied constant jsonb := '{"ok":false,"code":"denied"}'; limited constant jsonb := '{"ok":false,"code":"limit"}';
 q text; seg text; nation text; lang text; role_name text; mode text; pg integer; target_id uuid; setting public.mp3e_profiles%ROWTYPE; amount integer; rows jsonb; block_id uuid; kind_name text; reason_name text; visible_flag boolean; recognition_flag boolean; target_slug text;
BEGIN
 IF p_public IS NULL OR p_op IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN invalid; END IF;
 IF p_actor IS NULL THEN
  IF NOT p_public OR p_op<>'discover' THEN RETURN denied; END IF;
 ELSIF public.mp3c_plan(p_actor) IS NULL OR (NOT p_public AND NOT EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled)) THEN
  IF p_op='availability' THEN RETURN '{"ok":true,"available":false}'; END IF;
  RETURN denied;
 END IF;
 IF p_op='availability' THEN RETURN '{"ok":true,"available":true}'; END IF;
 IF p_op NOT IN ('discover','settings','publish','hide','follow','unfollow','save','unsave','block','unblock','blocks','report') THEN RETURN invalid; END IF;
 IF p_actor IS NULL THEN
  INSERT INTO public.mp3e_public_budget(singleton,minute,amount) VALUES(true,date_trunc('minute',now()),1)
  ON CONFLICT(singleton) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN public.mp3e_public_budget.minute=EXCLUDED.minute THEN public.mp3e_public_budget.amount+1 ELSE 1 END
  WHERE public.mp3e_public_budget.minute<>EXCLUDED.minute OR public.mp3e_public_budget.amount<300 RETURNING mp3e_public_budget.amount INTO amount;
 ELSE
  -- Serialize mutations (including opposing blocks) in initial controlled rollout. Reads remain concurrent.
  IF p_op NOT IN ('discover','settings','blocks') THEN PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0)); END IF;
  DELETE FROM public.mp3e_budget WHERE actor=p_actor AND day<(now() AT TIME ZONE 'UTC')::date;
  INSERT INTO public.mp3e_budget(actor,day,amount) VALUES(p_actor,(now() AT TIME ZONE 'UTC')::date,1)
  ON CONFLICT(actor,day) DO UPDATE SET amount=public.mp3e_budget.amount+1 WHERE public.mp3e_budget.amount<300 RETURNING mp3e_budget.amount INTO amount;
 END IF;
 -- Privacy actions must remain available even at quota.
 IF amount IS NULL AND p_op NOT IN ('hide','block','unblock','unfollow','unsave') THEN RETURN limited; END IF;
 IF p_op='settings' THEN
  SELECT * INTO setting FROM public.mp3e_profiles WHERE user_id=p_actor;
  RETURN jsonb_build_object('ok',true,'settings',jsonb_build_object('visible',COALESCE(setting.visible,false),'suspended',COALESCE(setting.suspended,false),'segment',COALESCE(setting.segment,''),'role',COALESCE(setting.role,''),'country',COALESCE(setting.country,''),'language',COALESCE(setting.language,''),'recognition',COALESCE(setting.recognition,false)));
 END IF;
 IF p_op='hide' THEN
  UPDATE public.mp3e_profiles SET visible=false,recognition=false,updated_at=now() WHERE user_id=p_actor;
  RETURN '{"ok":true}';
 END IF;
 IF p_op='publish' THEN
  seg:=COALESCE(p_data->>'segment',''); role_name:=COALESCE(p_data->>'role',''); nation:=COALESCE(p_data->>'country',''); lang:=COALESCE(p_data->>'language','');
  IF seg NOT IN ('','beauty','home','fashion','tech','education','music','services','other') OR role_name NOT IN ('','creator','affiliate','mentor','business','professional') OR nation !~ '^([A-Z]{2})?$' OR lang NOT IN ('','pt-BR','en-US','es-ES','fr-FR','de-DE','it-IT') OR jsonb_typeof(p_data->'recognition') IS DISTINCT FROM 'boolean' OR p_data->'consent' IS DISTINCT FROM 'true'::jsonb THEN RETURN invalid; END IF;
  recognition_flag:=(p_data->>'recognition')::boolean;
  IF NOT EXISTS(SELECT 1 FROM public.perfis_publicos v WHERE v.user_id=p_actor AND v.slug ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$') THEN RETURN denied; END IF;
  INSERT INTO public.mp3e_profiles(user_id,visible,segment,role,country,language,recognition) VALUES(p_actor,true,seg,role_name,nation,lang,recognition_flag)
  ON CONFLICT(user_id) DO UPDATE SET visible=true,segment=EXCLUDED.segment,role=EXCLUDED.role,country=EXCLUDED.country,language=EXCLUDED.language,recognition=EXCLUDED.recognition,updated_at=now() WHERE NOT public.mp3e_profiles.suspended;
  IF NOT FOUND THEN RETURN denied; END IF;
  RETURN '{"ok":true}';
 END IF;
 IF p_op='discover' THEN
  q:=btrim(COALESCE(p_data->>'q','')); seg:=COALESCE(p_data->>'segment',''); nation:=COALESCE(p_data->>'country',''); lang:=COALESCE(p_data->>'language',''); mode:=COALESCE(p_data->>'mode','all');
  IF COALESCE(p_data->>'page','0') !~ '^[0-9]{1,2}$' THEN RETURN invalid; END IF; pg:=COALESCE(p_data->>'page','0')::integer;
  IF char_length(q)>80 OR q ~ '[[:cntrl:]]' OR pg>19 OR mode NOT IN ('all','follow','save') OR (p_actor IS NULL AND mode<>'all') OR seg NOT IN ('','beauty','home','fashion','tech','education','music','services','other') OR nation !~ '^([A-Z]{2})?$' OR lang NOT IN ('','pt-BR','en-US','es-ES','fr-FR','de-DE','it-IT') THEN RETURN invalid; END IF;
  -- Explicit allowlist; no IDs, emails, contacts, billing, follower identities, sales, links or private data in output.
  WITH selected AS (
   SELECT e.user_id,v.slug,left(COALESCE(NULLIF(v.nome_negocio,''),v.slug),120) AS name,e.segment,e.role,e.country,e.language,e.recognition,
    EXISTS(SELECT 1 FROM public.mp3e_edges f WHERE f.actor=p_actor AND f.target=e.user_id AND f.kind='follow') AS followed,
    EXISTS(SELECT 1 FROM public.mp3e_edges f WHERE f.actor=p_actor AND f.target=e.user_id AND f.kind='save') AS saved
   FROM public.mp3e_profiles e JOIN public.perfis_publicos v ON v.user_id=e.user_id
   WHERE e.visible AND NOT e.suspended AND public.mp3c_plan(e.user_id) IS NOT NULL
   AND (p_public OR EXISTS(SELECT 1 FROM public.mp3c_pilot x WHERE x.user_id=e.user_id AND x.enabled))
   AND v.slug ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'
   AND (p_actor IS NULL OR (e.user_id<>p_actor AND NOT EXISTS(SELECT 1 FROM public.mp3e_blocks b WHERE (b.actor=p_actor AND b.target=e.user_id) OR (b.target=p_actor AND b.actor=e.user_id))))
   AND (q='' OR strpos(lower(v.slug),lower(q))>0 OR strpos(lower(COALESCE(v.nome_negocio,'')),lower(q))>0)
   AND (seg='' OR e.segment=seg) AND (nation='' OR e.country=nation) AND (lang='' OR e.language=lang)
   AND (mode='all' OR EXISTS(SELECT 1 FROM public.mp3e_edges f WHERE f.actor=p_actor AND f.target=e.user_id AND f.kind=mode))
   ORDER BY lower(COALESCE(v.nome_negocio,v.slug)),v.slug LIMIT 21 OFFSET pg*20
  ), decorated AS (
   SELECT slug,name,segment,role,country,language,followed,saved,
    (recognition AND EXISTS(SELECT 1 FROM public.mp3r_contributions r JOIN public.mp3r_catalog c ON c.ref_id=r.ref_id AND c.state='approved' WHERE r.actor_id=selected.user_id AND r.state='approved')) AS contributor
   FROM selected
  ) SELECT COALESCE(jsonb_agg(to_jsonb(decorated) ORDER BY lower(name),slug),'[]'::jsonb) INTO rows FROM decorated;
  RETURN jsonb_build_object('ok',true,'items',CASE WHEN jsonb_array_length(rows)>20 THEN rows-20 ELSE rows END,'more',jsonb_array_length(rows)>20 AND pg<19);
 END IF;
 IF p_op='blocks' THEN
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id',b.id,'slug',CASE WHEN e.visible AND NOT e.suspended THEN v.slug ELSE NULL END) ORDER BY b.created_at DESC),'[]'::jsonb) INTO rows
  FROM public.mp3e_blocks b LEFT JOIN public.mp3e_profiles e ON e.user_id=b.target LEFT JOIN public.perfis_publicos v ON v.user_id=b.target WHERE b.actor=p_actor;
  RETURN jsonb_build_object('ok',true,'items',rows);
 END IF;
 IF p_op='unblock' THEN
  IF COALESCE(p_data->>'id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN RETURN invalid; END IF;
  DELETE FROM public.mp3e_blocks WHERE actor=p_actor AND id=(p_data->>'id')::uuid; RETURN '{"ok":true}';
 END IF;
 target_slug:=COALESCE(p_data->>'slug',''); IF target_slug !~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' THEN RETURN invalid; END IF;
 SELECT e.user_id INTO target_id FROM public.mp3e_profiles e JOIN public.perfis_publicos v ON v.user_id=e.user_id WHERE v.slug=target_slug AND e.visible AND NOT e.suspended AND public.mp3c_plan(e.user_id) IS NOT NULL AND (p_public OR EXISTS(SELECT 1 FROM public.mp3c_pilot x WHERE x.user_id=e.user_id AND x.enabled));
 IF target_id IS NULL OR target_id=p_actor THEN RETURN denied; END IF;
 IF p_op='block' THEN
  IF (SELECT count(*) FROM public.mp3e_blocks WHERE actor=p_actor)>=500 AND NOT EXISTS(SELECT 1 FROM public.mp3e_blocks WHERE actor=p_actor AND target=target_id) THEN RETURN limited; END IF;
  INSERT INTO public.mp3e_blocks(actor,target) VALUES(p_actor,target_id) ON CONFLICT(actor,target) DO NOTHING;
  DELETE FROM public.mp3e_edges WHERE (actor=p_actor AND target=target_id) OR (actor=target_id AND target=p_actor); RETURN '{"ok":true}';
 END IF;
 IF EXISTS(SELECT 1 FROM public.mp3e_blocks WHERE (actor=p_actor AND target=target_id) OR (target=p_actor AND actor=target_id)) THEN RETURN denied; END IF;
 IF p_op='report' THEN
  reason_name:=COALESCE(p_data->>'reason',''); IF reason_name NOT IN ('spam','misleading','abuse','other') THEN RETURN invalid; END IF;
  IF (SELECT count(*) FROM public.mp3e_reports WHERE actor=p_actor)>=100 THEN RETURN limited; END IF;
  INSERT INTO public.mp3e_reports(actor,target,reason) VALUES(p_actor,target_id,reason_name) ON CONFLICT(actor,target) DO NOTHING; RETURN '{"ok":true}';
 END IF;
 kind_name:=CASE WHEN p_op IN ('follow','unfollow') THEN 'follow' ELSE 'save' END;
 IF p_op IN ('unfollow','unsave') THEN DELETE FROM public.mp3e_edges WHERE actor=p_actor AND target=target_id AND kind=kind_name;
 ELSE
  IF (SELECT count(*) FROM public.mp3e_edges WHERE actor=p_actor AND kind=kind_name)>=500 AND NOT EXISTS(SELECT 1 FROM public.mp3e_edges WHERE actor=p_actor AND target=target_id AND kind=kind_name) THEN RETURN limited; END IF;
  INSERT INTO public.mp3e_edges(actor,target,kind) VALUES(p_actor,target_id,kind_name) ON CONFLICT DO NOTHING;
 END IF;
 RETURN '{"ok":true}';
END $fn$;
REVOKE ALL ON FUNCTION public.mp3e_command(uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3e_command(uuid,text,jsonb,boolean) TO service_role;
COMMIT;
