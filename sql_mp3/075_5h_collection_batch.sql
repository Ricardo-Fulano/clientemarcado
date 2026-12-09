-- B75.5H: private collection creation and assignment, atomic and bounded.
BEGIN;
CREATE OR REPLACE FUNCTION public.mp3x_collection_batch(p_actor uuid,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $fn$
DECLARE ids uuid[]; n integer; titletext text; result jsonb; cid uuid; plan text;
BEGIN
 IF p_actor IS NULL THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_data) k WHERE k NOT IN ('title','ids')) OR jsonb_typeof(p_data->'title') IS DISTINCT FROM 'string' OR jsonb_typeof(p_data->'ids') IS DISTINCT FROM 'array' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 titletext:=btrim(p_data->>'title');
 IF char_length(titletext) NOT BETWEEN 1 AND 120 OR titletext ~ '[[:cntrl:]]' OR jsonb_array_length(p_data->'ids') NOT BETWEEN 1 AND 100 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_data->'ids') x WHERE jsonb_typeof(x) IS DISTINCT FROM 'string' OR (x#>>'{}') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 SELECT array_agg(x::uuid) INTO ids FROM jsonb_array_elements_text(p_data->'ids') x;
 IF (SELECT count(DISTINCT x) FROM unnest(ids) x)<>cardinality(ids) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 -- Same lock order and eligibility as mp3x_command; existing collection RPC enforces write quota and 20-collection cap.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
 PERFORM 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
 IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
 IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 plan:=public.mp3c_plan(p_actor);
 IF plan IS NULL OR plan NOT IN ('loja','essencial') THEN RETURN '{"ok":false,"code":"upgrade"}'; END IF;
 PERFORM 1 FROM public.mp3x_links WHERE owner_id=p_actor AND state='active' AND id=ANY(ids) ORDER BY id FOR UPDATE;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>cardinality(ids) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 result:=public.mp3x_command(p_actor,'collection',jsonb_build_object('title',titletext));
 IF result->>'ok' IS DISTINCT FROM 'true' THEN RETURN result; END IF;
 cid:=(result->>'id')::uuid;
 IF cid IS NULL THEN RAISE EXCEPTION 'collection creation returned no id'; END IF;
 UPDATE public.mp3x_links SET collection_id=cid,updated_at=now() WHERE owner_id=p_actor AND state='active' AND id=ANY(ids);
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>cardinality(ids) THEN RAISE EXCEPTION 'collection batch changed concurrently'; END IF;
 RETURN jsonb_build_object('ok',true,'id',cid,'count',n);
END $fn$;
REVOKE ALL ON FUNCTION public.mp3x_collection_batch(uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3x_collection_batch(uuid,jsonb) TO service_role;
COMMIT;
