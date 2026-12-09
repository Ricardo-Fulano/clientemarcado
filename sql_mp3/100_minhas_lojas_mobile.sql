-- B100: separate, bounded storage for a single authorized user photo. No changes to Feed/Catalog/legacy RPC.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp99_feed_access(uuid)') IS NULL OR NOT EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid='public.mp88_group_posts'::regclass AND attname='withdrawn_at' AND NOT attisdropped) THEN RAISE EXCEPTION 'B100 exige B98 e B99'; END IF;
END $$;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('mp100-offer-photos','mp100-offer-photos',true,1048576,ARRAY['image/webp']) ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp100-offer-photos' AND public AND file_size_limit=1048576 AND allowed_mime_types=ARRAY['image/webp']) THEN RAISE EXCEPTION 'Bucket B100 incompatível'; END IF; END $$;
-- Public object URLs are intentional; direct writes/listing from clients are blocked.
DROP POLICY IF EXISTS mp100_offer_photos_isolation ON storage.objects;
CREATE POLICY mp100_offer_photos_isolation ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id<>'mp100-offer-photos') WITH CHECK(bucket_id<>'mp100-offer-photos');
CREATE TABLE IF NOT EXISTS public.mp100_photo_quota(actor uuid NOT NULL,hash text NOT NULL CHECK(hash ~ '^[0-9a-f]{64}$'),created timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(actor,hash));
ALTER TABLE public.mp100_photo_quota ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp100_photo_quota FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp100_offer_snapshot(p_actor uuid,p_source text,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb;
BEGIN
 IF p_actor IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor) OR NOT (coalesce(p_admin,false) OR (coalesce(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled))) THEN RETURN NULL; END IF;
 SELECT jsonb_build_object('source',source,'title',title,'title_pending',title_pending,'price',price,'price_min',price_min,'price_max',price_max,'image',image,'expires',expires) INTO r FROM public.mp88_group_posts WHERE source=p_source AND withdrawn_at IS NULL AND expires>now() AND market IN ('shopee','mercadolivre','magalu','tiktok');
 RETURN r;
END $$;
CREATE OR REPLACE FUNCTION public.mp100_photo_reserve(p_actor uuid,p_source text,p_hash text,p_admin boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_actor IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor) OR NOT (coalesce(p_admin,false) OR (coalesce(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled))) OR p_source IS NULL OR length(p_source)>2048 OR p_hash IS NULL OR p_hash !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
 -- Other authors' shared offers cannot be overwritten with a new photo.
 IF NOT coalesce(p_admin,false) AND EXISTS(SELECT 1 FROM public.mp88_group_posts WHERE source=p_source AND publisher_id IS DISTINCT FROM p_actor) THEN RETURN false; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp100-photo-quota',0));
 IF EXISTS(SELECT 1 FROM public.mp100_photo_quota WHERE actor=p_actor AND hash=p_hash) THEN RETURN true; END IF;
 IF (SELECT count(*) FROM public.mp100_photo_quota WHERE actor=p_actor AND created>now()-interval '1 day')>=100 OR (SELECT count(*) FROM public.mp100_photo_quota WHERE actor=p_actor)>=500 OR (SELECT count(*) FROM public.mp100_photo_quota)>=5000 THEN RETURN false; END IF;
 INSERT INTO public.mp100_photo_quota(actor,hash) VALUES(p_actor,p_hash);RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.mp100_offer_snapshot(uuid,text,boolean),public.mp100_photo_reserve(uuid,text,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp100_offer_snapshot(uuid,text,boolean),public.mp100_photo_reserve(uuid,text,text,boolean) TO service_role;
COMMIT;
SELECT jsonb_build_object('b100',true,'bucket',EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp100-offer-photos' AND public),'rpc_anon',has_function_privilege('anon','public.mp100_photo_reserve(uuid,text,text,boolean)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp100_photo_reserve(uuid,text,text,boolean)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp100_photo_reserve(uuid,text,text,boolean)','EXECUTE')) AS b100_verificacao;
