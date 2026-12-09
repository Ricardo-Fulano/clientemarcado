-- B102: optional community destination, existing bank remains mandatory.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp101_shared_command(uuid,text,jsonb,boolean)') IS NULL OR to_regprocedure('public.mp3c_command(uuid,text,jsonb)') IS NULL THEN RAISE EXCEPTION 'B102 exige B101 e Comunidades'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.mp102_contribute_community(p_actor uuid,p_data jsonb,p_admin boolean,p_community uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d jsonb; saved jsonb; material jsonb; offer_id uuid; link text; existing_id uuid;
BEGIN
 IF p_actor IS NULL OR p_community IS NULL THEN RETURN '{"ok":false,"code":"community_failed"}'; END IF;
 -- Existing authorization; never use commerce admin as community owner.
 d:=public.mp3c_command(p_actor,'detail',jsonb_build_object('id',p_community));
 IF d->'ok' IS DISTINCT FROM 'true'::jsonb OR d->'manage' IS DISTINCT FROM 'true'::jsonb THEN RETURN '{"ok":false,"code":"community_failed"}'; END IF;
 -- In this subtransaction both destinations succeed or both roll back.
 -- Existing bank RPC validates access, quotas, ownership and complete preview.
 saved:=public.mp101_shared_command(p_actor,'contribute',p_data,p_admin);
 IF saved->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN saved; END IF;
 offer_id:=(saved->>'id')::uuid;
 link:='https://minipage.pro/painel/commerce?oferta='||offer_id::text;
 -- Serialize duplicate checks for the same community and bank offer; no duplicate material on retry.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp102:'||p_community::text||':'||offer_id::text,0));
 -- Recheck permissions before reporting an existing link.
 d:=public.mp3c_command(p_actor,'detail',jsonb_build_object('id',p_community));
 IF d->'ok' IS DISTINCT FROM 'true'::jsonb OR d->'manage' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION USING ERRCODE='P1020',MESSAGE='community denied'; END IF;
 SELECT id INTO existing_id FROM public.mp3c_materials WHERE community_id=p_community AND state='active' AND kind='material' AND url=link ORDER BY created_at DESC LIMIT 1;
 IF existing_id IS NOT NULL THEN RETURN saved||jsonb_build_object('community_saved',true,'material_id',existing_id); END IF;
 -- Existing material command revalidates current plan, membership, roles, quotas and emits notifications/audit.
 -- No affiliate link or coupon from the contributor is attached to this material.
 material:=public.mp3c_command(p_actor,'material',jsonb_build_object('id',p_community,'target',NULL,'category',NULL,'kind','material','title',left(p_data->>'title',120),'body','','url',link,'rights',true));
 IF material->'ok' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION USING ERRCODE='P1020',MESSAGE='community write rejected'; END IF;
 RETURN saved||jsonb_build_object('community_saved',true,'material_id',material->>'id');
EXCEPTION WHEN SQLSTATE 'P1020' THEN RETURN '{"ok":false,"code":"community_failed"}';
END $$;
-- Exact offer read uses the original commerce gate and the same list visibility/ownership conditions.
CREATE OR REPLACE FUNCTION public.mp102_shared_item(p_actor uuid,p_id uuid,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE gate jsonb; rows jsonb;
BEGIN
 gate:=public.mp88_group_command(p_actor,'list','{"q":"","category":"all","offset":0,"market":"all"}'::jsonb,p_admin);
 IF gate->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN gate; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) INTO rows FROM (
  SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.price_min,p.price_max,p.previous,p.created,p.expires,p.title_pending,p.image,o.url AS "ownUrl",o.coupon,(p.publisher_id=p_actor OR coalesce(p_admin,false)) AS "canRemove"
  FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor
  WHERE p.id=p_id AND p.market IN ('shopee','mercadolivre','tiktok') AND p.withdrawn_at IS NULL AND NOT p.title_pending AND p.image IS NOT NULL AND (p.price IS NOT NULL OR (p.price_min IS NOT NULL AND p.price_max IS NOT NULL)) AND (p.expires>now()-interval '7 days' OR o.post_id IS NOT NULL)
 ) x;
 RETURN gate||jsonb_build_object('items',rows,'shared_version',101);
END $$;
-- The material is an ordinary private community material. Read cards only after existing member check.
-- No public club, personal commission, raw source or private membership data are exposed to the browser.
CREATE OR REPLACE FUNCTION public.mp102_community_cards(p_actor uuid,p_community uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE gate jsonb; rows jsonb;
BEGIN
 gate:=public.mp3c_command(p_actor,'detail',jsonb_build_object('id',p_community));
 IF gate->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) INTO rows FROM (
  SELECT m.id AS material_id,p.id AS offer_id,p.title,p.source,p.image,p.price,p.price_min,p.price_max,p.expires
  FROM public.mp3c_materials m JOIN public.mp88_group_posts p ON m.url='https://minipage.pro/painel/commerce?oferta='||p.id::text
  WHERE m.community_id=p_community AND m.state='active' AND m.kind='material' AND p.withdrawn_at IS NULL AND NOT p.title_pending AND p.market IN ('shopee','mercadolivre','tiktok')
  ORDER BY m.created_at DESC LIMIT 100
 )x;
 RETURN jsonb_build_object('ok',true,'items',rows);
END $$;
REVOKE ALL ON FUNCTION public.mp102_contribute_community(uuid,jsonb,boolean,uuid),public.mp102_shared_item(uuid,uuid,boolean),public.mp102_community_cards(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp102_contribute_community(uuid,jsonb,boolean,uuid),public.mp102_shared_item(uuid,uuid,boolean),public.mp102_community_cards(uuid,uuid) TO service_role;
DO $$ DECLARE f text; BEGIN FOREACH f IN ARRAY ARRAY['public.mp102_contribute_community(uuid,jsonb,boolean,uuid)','public.mp102_shared_item(uuid,uuid,boolean)','public.mp102_community_cards(uuid,uuid)'] LOOP IF has_function_privilege('anon',f,'EXECUTE') OR has_function_privilege('authenticated',f,'EXECUTE') OR NOT has_function_privilege('service_role',f,'EXECUTE') THEN RAISE EXCEPTION 'B102 privilege mismatch: %',f; END IF; END LOOP; END $$;
COMMIT;
SELECT jsonb_build_object('b102',true,'rpc_anon',has_function_privilege('anon','public.mp102_contribute_community(uuid,jsonb,boolean,uuid)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp102_contribute_community(uuid,jsonb,boolean,uuid)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp102_contribute_community(uuid,jsonb,boolean,uuid)','EXECUTE')) AS b102_verificacao;
