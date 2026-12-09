BEGIN;
SET LOCAL lock_timeout='5s';
CREATE TABLE IF NOT EXISTS public.mp88_group_posts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL CHECK(length(source) BETWEEN 10 AND 2048), market text NOT NULL CHECK(market IN ('shopee','mercadolivre','amazon','magalu','tiktok','shein')), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 160), category text NOT NULL CHECK(category IN ('home','fashion','beauty','tech','baby','sports','pets','auto','other')), price numeric(12,2) CHECK(price>0 AND price<=1000000), previous numeric(12,2) CHECK(previous>price AND previous<=1000000 AND price IS NOT NULL), created timestamptz NOT NULL DEFAULT now(), expires timestamptz NOT NULL DEFAULT now()+interval '24 hours', UNIQUE(source)
);
CREATE TABLE IF NOT EXISTS public.mp88_group_own(
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES public.mp88_group_posts(id) ON DELETE CASCADE, url text NOT NULL CHECK(length(url) BETWEEN 10 AND 2048), coupon text CHECK(coupon ~ '^[A-Za-z0-9_-]{1,40}$'), updated timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(actor_id,post_id)
);
CREATE INDEX IF NOT EXISTS mp88_posts_recent ON public.mp88_group_posts(created DESC,id);
CREATE INDEX IF NOT EXISTS mp88_posts_category ON public.mp88_group_posts(category,created DESC,id);
ALTER TABLE public.mp88_group_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp88_group_own ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp88_group_posts,public.mp88_group_own FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp88_group_command(p_actor uuid,p_op text,p_data jsonb,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; minute_now bigint; rid uuid; r jsonb; term text; cat text; offst integer; m text; u text;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF NOT COALESCE(p_admin,false) AND NOT (COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled)) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 minute_now:=floor(extract(epoch FROM clock_timestamp())/60)::bigint;
 INSERT INTO public.mp80a_limits(actor_id,minute,amount) VALUES(p_actor,minute_now,1) ON CONFLICT(actor_id) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp80a_limits.minute=EXCLUDED.minute THEN mp80a_limits.amount+1 ELSE 1 END WHERE mp80a_limits.minute<>EXCLUDED.minute OR mp80a_limits.amount<30 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 IF p_op='list' THEN
  term:=coalesce(p_data->>'q',''); cat:=p_data->>'category'; offst:=(p_data->>'offset')::int;
  IF length(term)>80 OR cat IS NULL OR cat NOT IN ('all','home','fashion','beauty','tech','baby','sports','pets','auto','other') OR offst IS NULL OR offst NOT BETWEEN 0 AND 200 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created DESC,x.id),'[]'::jsonb) INTO r FROM (SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.previous,p.created,p.expires,o.url AS "ownUrl",o.coupon FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.expires>now() AND (cat='all' OR p.category=cat) AND (term='' OR to_tsvector('simple'::regconfig,p.title) @@ plainto_tsquery('simple'::regconfig,term)) ORDER BY p.created DESC,p.id LIMIT 21 OFFSET offst)x;
  RETURN jsonb_build_object('ok',true,'items',r,'admin',coalesce(p_admin,false));
 ELSIF p_op='post' THEN
  IF NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  PERFORM pg_advisory_xact_lock(88001);
  DELETE FROM public.mp88_group_posts WHERE expires<now()-interval '7 days';
  IF (SELECT count(*) FROM public.mp88_group_posts)>=5000 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_posts WHERE source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp88_group_posts(source,market,title,category,price,previous) VALUES(p_data->>'source',p_data->>'market',p_data->>'title',p_data->>'category',(p_data->>'price')::numeric,(p_data->>'previous')::numeric)
  ON CONFLICT(source) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,price=EXCLUDED.price,previous=EXCLUDED.previous,created=now(),expires=now()+interval '24 hours' RETURNING id INTO rid;
  SELECT to_jsonb(p)||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r);
 ELSIF p_op='remove' THEN
  IF NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  DELETE FROM public.mp88_group_posts WHERE id=(p_data->>'id')::uuid; RETURN '{"ok":true}';
 ELSIF p_op='own' THEN
  rid:=(p_data->>'id')::uuid;
  SELECT market,source INTO m,u FROM public.mp88_group_posts WHERE id=rid AND expires>now();
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  IF p_data->>'source' IS DISTINCT FROM u OR p_data->>'market' IS DISTINCT FROM m OR p_data->'confirmed' IS DISTINCT FROM 'true'::jsonb THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text,88));
  IF (SELECT count(*) FROM public.mp88_group_own WHERE actor_id=p_actor)>=500 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own WHERE actor_id=p_actor AND post_id=rid) THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp88_group_own(actor_id,post_id,url,coupon) VALUES(p_actor,rid,p_data->>'url',p_data->>'coupon') ON CONFLICT(actor_id,post_id) DO UPDATE SET url=EXCLUDED.url,coupon=EXCLUDED.coupon,updated=now();
  RETURN '{"ok":true}';
 END IF;
 RETURN '{"ok":false,"code":"invalid"}';
EXCEPTION WHEN data_exception OR check_violation OR not_null_violation THEN RETURN '{"ok":false,"code":"invalid"}';
END $$;
REVOKE ALL ON FUNCTION public.mp88_group_command(uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp88_group_command(uuid,text,jsonb,boolean) TO service_role;
COMMIT;
