-- B94: incremental, requires B90 and B91. No data removal, no new grants.
BEGIN;
SET LOCAL lock_timeout='5s';
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp91_previous_valid') OR to_regclass('public.mp90_shop_refs') IS NULL THEN RAISE EXCEPTION 'B94 requires B90 and B91'; END IF;
 IF to_regprocedure('public.mp88_group_command(uuid,text,jsonb,boolean)') IS NULL THEN RAISE EXCEPTION 'B94: RPC missing'; END IF;
 IF position('version'',90' in pg_get_functiondef('public.mp88_group_command(uuid,text,jsonb,boolean)'::regprocedure))=0 THEN RAISE EXCEPTION 'B94: unexpected RPC version'; END IF;
END $$;
ALTER TABLE public.mp88_group_posts ADD COLUMN IF NOT EXISTS price_min numeric(12,2), ADD COLUMN IF NOT EXISTS price_max numeric(12,2);
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp94_price_range_valid') THEN
  ALTER TABLE public.mp88_group_posts ADD CONSTRAINT mp94_price_range_valid CHECK ((price_min IS NULL AND price_max IS NULL) OR (price IS NULL AND previous IS NULL AND price_min IS NOT NULL AND price_max IS NOT NULL AND price_min>0 AND price_max>price_min AND price_max<=1000000));
 END IF;
END $$;
CREATE OR REPLACE FUNCTION public.mp88_group_command(p_actor uuid,p_op text,p_data jsonb,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; minute_now bigint; rid uuid; r jsonb; term text; cat text; offst integer; m text; u text;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF NOT COALESCE(p_admin,false) AND NOT (COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled)) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 minute_now:=floor(extract(epoch FROM clock_timestamp())/60)::bigint;
 INSERT INTO public.mp80a_limits(actor_id,minute,amount) VALUES(p_actor,minute_now,1) ON CONFLICT(actor_id) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp80a_limits.minute=EXCLUDED.minute THEN mp80a_limits.amount+1 ELSE 1 END WHERE mp80a_limits.minute<>EXCLUDED.minute OR mp80a_limits.amount<30 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 IF p_op='reference' THEN
  m:=p_data->>'market'; u:=p_data->>'value'; IF m IS NULL OR m NOT IN ('shopee','mercadolivre','magalu','tiktok') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF u IS NULL THEN DELETE FROM public.mp90_shop_refs WHERE actor_id=p_actor AND market=m; ELSE INSERT INTO public.mp90_shop_refs(actor_id,market,reference) VALUES(p_actor,m,u) ON CONFLICT(actor_id,market) DO UPDATE SET reference=EXCLUDED.reference; END IF;
  RETURN jsonb_build_object('ok',true,'references',coalesce((SELECT jsonb_object_agg(market,reference) FROM public.mp90_shop_refs WHERE actor_id=p_actor),'{}'::jsonb));
 ELSIF p_op='handoff' THEN
  SELECT jsonb_build_object('id',p.id,'source',p.source,'title',p.title,'price',p.price,'image',p.image,'url',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=(p_data->>'id')::uuid AND p.expires>now() AND p.market IN ('shopee','mercadolivre','magalu','tiktok');
  IF r IS NULL THEN RETURN '{"ok":false,"code":"denied"}'; END IF; RETURN jsonb_build_object('ok',true,'handoff',r);
 ELSIF p_op='list' THEN
  term:=coalesce(p_data->>'q',''); cat:=p_data->>'category'; offst:=(p_data->>'offset')::int; m:=coalesce(p_data->>'market','all');
  IF m NOT IN ('all','shopee','mercadolivre','magalu','tiktok') OR length(term)>80 OR cat IS NULL OR cat NOT IN ('all','home','fashion','beauty','tech','baby','sports','pets','auto','other') OR offst IS NULL OR offst NOT BETWEEN 0 AND 5000 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created DESC,x.id),'[]'::jsonb) INTO r FROM (SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.price_min,p.price_max,p.previous,p.created,p.expires,p.title_pending,p.image,o.url AS "ownUrl",o.coupon FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.market IN ('shopee','mercadolivre','magalu','tiktok') AND (m='all' OR p.market=m) AND p.expires>now()-interval '7 days' AND (cat='all' OR p.category=cat) AND (term='' OR to_tsvector('simple'::regconfig,p.title) @@ plainto_tsquery('simple'::regconfig,term)) ORDER BY p.created DESC,p.id LIMIT 21 OFFSET offst)x;
  RETURN jsonb_build_object('ok',true,'items',r,'admin',coalesce(p_admin,false),'version',90,'preview_version',94,'references',coalesce((SELECT jsonb_object_agg(market,reference) FROM public.mp90_shop_refs WHERE actor_id=p_actor),'{}'::jsonb));
 ELSIF p_op IN ('post','publish','publish94') THEN
  IF p_op='post' AND NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  PERFORM pg_advisory_xact_lock(88001);
  IF p_data->>'market' NOT IN ('shopee','mercadolivre','magalu','tiktok') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_op IN ('publish','publish94') AND (p_data->>'url' IS NULL OR p_data->'confirmed' IS DISTINCT FROM 'true'::jsonb OR (p_data->>'url'=p_data->>'source' AND (p_data->'alreadyOwn' IS DISTINCT FROM 'true'::jsonb OR EXISTS(SELECT 1 FROM public.mp88_group_posts x WHERE x.source=p_data->>'source' AND x.publisher_id IS DISTINCT FROM p_actor AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own o WHERE o.post_id=x.id AND o.actor_id=p_actor AND o.url=x.source))))) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_op IN ('publish','publish94') THEN PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text,88)); END IF;
  IF p_op IN ('publish','publish94') AND (SELECT count(*) FROM public.mp88_group_own WHERE actor_id=p_actor)>=500 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own o JOIN public.mp88_group_posts p ON p.id=o.post_id WHERE o.actor_id=p_actor AND p.source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  IF (SELECT count(*) FROM public.mp88_group_posts)>=5000 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_posts WHERE source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp88_group_posts AS p(source,market,title,category,price,price_min,price_max,previous,image,title_pending,publisher_id) VALUES(p_data->>'source',p_data->>'market',p_data->>'title',p_data->>'category',(p_data->>'price')::numeric,(p_data->>'price_min')::numeric,(p_data->>'price_max')::numeric,(p_data->>'previous')::numeric,p_data->>'image',coalesce((p_data->>'title_pending')::boolean,false),p_actor)
  ON CONFLICT(source) DO UPDATE SET title=CASE WHEN EXCLUDED.title_pending AND NOT p.title_pending THEN p.title ELSE EXCLUDED.title END,category=CASE WHEN EXCLUDED.title_pending AND NOT p.title_pending THEN p.category ELSE EXCLUDED.category END,title_pending=p.title_pending AND EXCLUDED.title_pending,price=EXCLUDED.price,price_min=EXCLUDED.price_min,price_max=EXCLUDED.price_max,previous=EXCLUDED.previous,image=coalesce(EXCLUDED.image,p.image),created=now(),expires=now()+interval '24 hours' WHERE p.publisher_id=p_actor OR coalesce(p_admin,false) RETURNING id INTO rid;
  IF rid IS NULL THEN SELECT id INTO rid FROM public.mp88_group_posts WHERE source=p_data->>'source' AND expires>now(); END IF;
  IF rid IS NULL THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_op IN ('publish','publish94') THEN INSERT INTO public.mp88_group_own(actor_id,post_id,url,coupon) VALUES(p_actor,rid,p_data->>'url',p_data->>'coupon') ON CONFLICT(actor_id,post_id) DO UPDATE SET url=EXCLUDED.url,coupon=EXCLUDED.coupon,updated=now(); END IF;
  SELECT (to_jsonb(p)-'publisher_id')||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r,'version',90,'preview_version',94);
 ELSIF p_op IN ('enrich','enrich94') THEN
  rid:=(p_data->>'id')::uuid;
  UPDATE public.mp88_group_posts AS p SET
   title=CASE WHEN p.title_pending AND p_data->>'title' IS NOT NULL THEN p_data->>'title' ELSE p.title END,
   category=CASE WHEN p.title_pending AND p_data->>'title' IS NOT NULL THEN p_data->>'category' ELSE p.category END,
   title_pending=CASE WHEN p_data->>'title' IS NOT NULL THEN false ELSE p.title_pending END,
   price=CASE WHEN p.price_min IS NOT NULL THEN p.price ELSE coalesce(p.price,(p_data->>'price')::numeric) END,
   price_min=CASE WHEN p.price IS NULL AND p.price_min IS NULL AND p_data->>'price' IS NULL THEN (p_data->>'price_min')::numeric ELSE p.price_min END,
   price_max=CASE WHEN p.price IS NULL AND p.price_max IS NULL AND p_data->>'price' IS NULL THEN (p_data->>'price_max')::numeric ELSE p.price_max END,
   image=coalesce(p_data->>'image',p.image)
  WHERE p.id=rid AND (p.publisher_id=p_actor OR coalesce(p_admin,false)) AND p.source=p_data->>'source' AND p.created=(p_data->>'created')::timestamptz AND p.expires>now();
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  SELECT (to_jsonb(p)-'publisher_id')||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r,'version',90,'preview_version',94);
 ELSIF p_op='remove' THEN
  IF NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  DELETE FROM public.mp88_group_posts WHERE id=(p_data->>'id')::uuid; RETURN '{"ok":true}';
 ELSIF p_op='own' THEN
  rid:=(p_data->>'id')::uuid;
  SELECT market,source INTO m,u FROM public.mp88_group_posts WHERE id=rid AND expires>now() AND market IN ('shopee','mercadolivre','magalu','tiktok');
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  IF p_data->>'source' IS DISTINCT FROM u OR p_data->>'market' IS DISTINCT FROM m OR p_data->'confirmed' IS DISTINCT FROM 'true'::jsonb THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_data->>'url'=u AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own WHERE actor_id=p_actor AND post_id=rid AND url=u) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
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
SELECT jsonb_build_object('b94',true,'faixa_preco',EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp94_price_range_valid'),'rpc_anon',has_function_privilege('anon','public.mp88_group_command(uuid,text,jsonb,boolean)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp88_group_command(uuid,text,jsonb,boolean)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp88_group_command(uuid,text,jsonb,boolean)','EXECUTE')) AS b94_verificacao;

