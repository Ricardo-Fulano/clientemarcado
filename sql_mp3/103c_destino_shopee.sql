-- B103C: additive migration; execute in Supabase SQL Editor before installation.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp102_contribute_community(uuid,jsonb,boolean,uuid)') IS NULL OR to_regprocedure('public.mp101_shared_command(uuid,text,jsonb,boolean)') IS NULL THEN RAISE EXCEPTION 'B103C exige B101/B102'; END IF;
END $$;
ALTER TABLE public.mp88_group_posts ADD COLUMN IF NOT EXISTS product_destination text;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp103c_shopee_destination_check') THEN
  ALTER TABLE public.mp88_group_posts ADD CONSTRAINT mp103c_shopee_destination_check CHECK (product_destination IS NULL OR (market='shopee' AND product_destination ~ '^https://shopee[.]com[.]br/product/[0-9]{1,24}/[0-9]{1,24}$'));
 END IF;
END $$;
-- Preserve the original authorization, quota, community membership and transaction.
-- Only the server sends the destination from the verified, actor/source-bound preview.
CREATE OR REPLACE FUNCTION public.mp103c_contribute(p_actor uuid,p_data jsonb,p_admin boolean,p_community uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb; dest text; rid uuid;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR p_data->>'market' IS DISTINCT FROM 'shopee' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 dest:=p_data->>'product_destination';
 IF dest IS NOT NULL AND dest !~ '^https://shopee[.]com[.]br/product/[0-9]{1,24}/[0-9]{1,24}$' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 IF p_community IS NULL THEN r:=public.mp101_shared_command(p_actor,'contribute',p_data-'product_destination',p_admin);
 ELSE r:=public.mp102_contribute_community(p_actor,p_data-'product_destination',p_admin,p_community); END IF;
 IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF;
 rid:=(r->>'id')::uuid;
 UPDATE public.mp88_group_posts SET product_destination=dest WHERE id=rid AND market='shopee' AND source=p_data->>'source';
 IF NOT FOUND THEN RAISE EXCEPTION 'B103C: oferta não corresponde ao destino'; END IF;
 RETURN r;
END $$;
-- Called only after the existing authenticated, pilot-only shared_item gate succeeds.
CREATE OR REPLACE FUNCTION public.mp103c_destination(p_id uuid,p_source text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT product_destination FROM public.mp88_group_posts WHERE id=p_id AND source=p_source AND market='shopee' AND withdrawn_at IS NULL AND expires>now();
$$;
REVOKE ALL ON FUNCTION public.mp103c_contribute(uuid,jsonb,boolean,uuid),public.mp103c_destination(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp103c_contribute(uuid,jsonb,boolean,uuid),public.mp103c_destination(uuid,text) TO service_role;
COMMIT;
SELECT jsonb_build_object('b103c',true,'rpc_anon',has_function_privilege('anon','public.mp103c_destination(uuid,text)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp103c_contribute(uuid,jsonb,boolean,uuid)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp103c_destination(uuid,text)','EXECUTE')) AS b103c_verificacao;
