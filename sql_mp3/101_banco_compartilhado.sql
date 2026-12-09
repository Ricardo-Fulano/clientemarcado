-- B101: isolated shared bank and personal saved links. No deletion or changes to legacy RPCs.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp88_group_command(uuid,text,jsonb,boolean)') IS NULL OR to_regprocedure('public.mp100_offer_snapshot(uuid,text,boolean)') IS NULL OR to_regprocedure('public.mp99_feed_access(uuid)') IS NULL THEN RAISE EXCEPTION 'B101 exige B94 a B100 instalados'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.mp101_shared_command(p_actor uuid,p_op text,p_data jsonb,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE gate jsonb; r jsonb; rid uuid; term text; cat text; offst integer; m text; favorites boolean;
BEGIN
 IF p_op NOT IN ('list','contribute') OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 -- Same existing eligibility, server-only access and quota, with no elevation of admin.
 gate:=public.mp88_group_command(p_actor,'list',CASE WHEN p_op='list' THEN p_data ELSE '{"q":"","category":"all","offset":0,"market":"all"}'::jsonb END,p_admin);
 IF gate->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN gate; END IF;
 IF p_op='list' THEN
  term:=coalesce(p_data->>'q',''); cat:=p_data->>'category'; offst:=(p_data->>'offset')::int; m:=coalesce(p_data->>'market','all'); favorites:=coalesce((p_data->>'favorites')::boolean,false);
  IF m NOT IN ('all','shopee','mercadolivre','tiktok') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created DESC,x.id),'[]'::jsonb) INTO r FROM (
   SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.price_min,p.price_max,p.previous,p.created,p.expires,p.title_pending,p.image,o.url AS "ownUrl",o.coupon,(p.publisher_id=p_actor OR coalesce(p_admin,false)) AS "canRemove"
   FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor
   WHERE p.market IN ('shopee','mercadolivre','tiktok') AND (m='all' OR p.market=m) AND p.withdrawn_at IS NULL
    AND NOT p.title_pending AND p.image IS NOT NULL AND (p.price IS NOT NULL OR (p.price_min IS NOT NULL AND p.price_max IS NOT NULL))
    AND ((favorites AND o.post_id IS NOT NULL) OR (NOT favorites AND p.expires>now()-interval '7 days'))
    AND (cat='all' OR p.category=cat) AND (term='' OR to_tsvector('simple'::regconfig,p.title) @@ plainto_tsquery('simple'::regconfig,term))
   ORDER BY p.created DESC,p.id LIMIT 21 OFFSET offst)x;
  RETURN gate||jsonb_build_object('items',r,'shared_version',101);
 END IF;
 IF p_data->>'market' NOT IN ('shopee','mercadolivre','tiktok') OR coalesce(p_data->>'title','')='' OR coalesce(p_data->>'image','')='' OR (p_data->>'price' IS NULL AND (p_data->>'price_min' IS NULL OR p_data->>'price_max' IS NULL)) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(88001);
 IF (SELECT count(*) FROM public.mp88_group_posts)>=5000 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_posts WHERE source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 INSERT INTO public.mp88_group_posts AS p(source,market,title,category,price,price_min,price_max,previous,image,title_pending,publisher_id)
 VALUES(p_data->>'source',p_data->>'market',p_data->>'title',p_data->>'category',(p_data->>'price')::numeric,(p_data->>'price_min')::numeric,(p_data->>'price_max')::numeric,NULL,p_data->>'image',false,p_actor)
 ON CONFLICT(source) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,price=EXCLUDED.price,price_min=EXCLUDED.price_min,price_max=EXCLUDED.price_max,previous=NULL,image=EXCLUDED.image,title_pending=false,created=now(),expires=now()+interval '24 hours',withdrawn_at=NULL WHERE p.publisher_id=p_actor OR coalesce(p_admin,false) RETURNING id INTO rid;
 IF rid IS NULL THEN RETURN '{"ok":false,"code":"already_shared"}'; END IF;
 -- No personal link is created, copied or attributed by contributing.
 RETURN jsonb_build_object('ok',true,'id',rid);
EXCEPTION WHEN data_exception OR check_violation OR not_null_violation THEN RETURN '{"ok":false,"code":"invalid"}';
END $$;
REVOKE ALL ON FUNCTION public.mp101_shared_command(uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp101_shared_command(uuid,text,jsonb,boolean) TO service_role;
COMMIT;
SELECT jsonb_build_object('b101',true,'rpc_anon',has_function_privilege('anon','public.mp101_shared_command(uuid,text,jsonb,boolean)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp101_shared_command(uuid,text,jsonb,boolean)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp101_shared_command(uuid,text,jsonb,boolean)','EXECUTE')) AS b101_verificacao;
