-- B89: incremental migration; run only after B88. No destructive table rebuild.
BEGIN;
SET LOCAL lock_timeout='5s';
ALTER TABLE public.mp88_group_posts ADD COLUMN IF NOT EXISTS title_pending boolean NOT NULL DEFAULT false;
ALTER TABLE public.mp88_group_posts ADD COLUMN IF NOT EXISTS image text CHECK(image IS NULL OR (length(image)<=2048 AND image LIKE 'https://%'));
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
  IF length(term)>80 OR cat IS NULL OR cat NOT IN ('all','home','fashion','beauty','tech','baby','sports','pets','auto','other') OR offst IS NULL OR offst NOT BETWEEN 0 AND 5000 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created DESC,x.id),'[]'::jsonb) INTO r FROM (SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.previous,p.created,p.expires,p.title_pending,p.image,o.url AS "ownUrl",o.coupon FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.expires>now()-interval '7 days' AND (cat='all' OR p.category=cat) AND (term='' OR to_tsvector('simple'::regconfig,p.title) @@ plainto_tsquery('simple'::regconfig,term)) ORDER BY p.created DESC,p.id LIMIT 21 OFFSET offst)x;
  RETURN jsonb_build_object('ok',true,'items',r,'admin',coalesce(p_admin,false),'version',89);
 ELSIF p_op='post' THEN
  IF NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  PERFORM pg_advisory_xact_lock(88001);
  DELETE FROM public.mp88_group_posts WHERE expires<now()-interval '7 days';
  IF (SELECT count(*) FROM public.mp88_group_posts)>=5000 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_posts WHERE source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp88_group_posts AS p(source,market,title,category,price,previous,title_pending) VALUES(p_data->>'source',p_data->>'market',p_data->>'title',p_data->>'category',(p_data->>'price')::numeric,(p_data->>'previous')::numeric,coalesce((p_data->>'title_pending')::boolean,false))
  ON CONFLICT(source) DO UPDATE SET title=CASE WHEN EXCLUDED.title_pending AND NOT p.title_pending THEN p.title ELSE EXCLUDED.title END,category=CASE WHEN EXCLUDED.title_pending AND NOT p.title_pending THEN p.category ELSE EXCLUDED.category END,title_pending=p.title_pending AND EXCLUDED.title_pending,price=EXCLUDED.price,previous=EXCLUDED.previous,created=now(),expires=now()+interval '24 hours' RETURNING id INTO rid;
  SELECT to_jsonb(p)||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r,'version',89);
 ELSIF p_op='enrich' THEN
  IF NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  rid:=(p_data->>'id')::uuid;
  UPDATE public.mp88_group_posts AS p SET
   title=CASE WHEN p.title_pending AND p_data->>'title' IS NOT NULL THEN p_data->>'title' ELSE p.title END,
   category=CASE WHEN p.title_pending AND p_data->>'title' IS NOT NULL THEN p_data->>'category' ELSE p.category END,
   title_pending=CASE WHEN p_data->>'title' IS NOT NULL THEN false ELSE p.title_pending END,
   price=coalesce(p.price,(p_data->>'price')::numeric),image=coalesce(p_data->>'image',p.image)
  WHERE p.id=rid AND p.source=p_data->>'source' AND p.created=(p_data->>'created')::timestamptz AND p.expires>now();
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  SELECT to_jsonb(p)||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r,'version',89);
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
NOTIFY pgrst, 'reload schema';
COMMIT;
