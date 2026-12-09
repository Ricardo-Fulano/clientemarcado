BEGIN;
CREATE TABLE IF NOT EXISTS public.mp3v1_gallery (
 link_id uuid PRIMARY KEY, owner_id uuid NOT NULL, original_url text NOT NULL,
 slots integer[] NOT NULL DEFAULT '{}', remote_slots integer[] NOT NULL DEFAULT '{}', remote_sources jsonb NOT NULL DEFAULT '{}'::jsonb, price text, updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(owner_id,link_id) REFERENCES public.mp3x_links(owner_id,id) ON DELETE CASCADE,
 CHECK(cardinality(slots)<=8 AND slots <@ ARRAY[1,2,3,4,5,6,7,8]), CHECK(remote_slots <@ slots), CHECK(jsonb_typeof(remote_sources)='object' AND octet_length(remote_sources::text)<=18000), CHECK(price IS NULL OR char_length(price) BETWEEN 1 AND 60)
);
CREATE TABLE IF NOT EXISTS public.mp3v1_upload_quota(owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, day date NOT NULL, count integer NOT NULL CHECK(count BETWEEN 1 AND 32));
ALTER TABLE public.mp3v1_gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp3v1_upload_quota ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3v1_gallery,public.mp3v1_upload_quota FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.mp3v1_gallery,public.mp3v1_upload_quota TO service_role;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('mp3-commerce-v1','mp3-commerce-v1',false,307200,ARRAY['image/webp']) ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp3-commerce-v1' AND NOT public AND file_size_limit=307200 AND allowed_mime_types=ARRAY['image/webp']) THEN RAISE EXCEPTION 'Bucket divergente'; END IF; END $$;
DROP POLICY IF EXISTS mp3v1_isolation ON storage.objects;
CREATE POLICY mp3v1_isolation ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id<>'mp3-commerce-v1') WITH CHECK(bucket_id<>'mp3-commerce-v1');
-- All mutations use the existing actor lock. No caller can supply an arbitrary storage path.
CREATE OR REPLACE FUNCTION public.mp3v1_gallery_command(p_actor uuid,p_id uuid,p_url text,p_op text,p_slot integer DEFAULT NULL,p_slots integer[] DEFAULT NULL,p_price text DEFAULT NULL,p_remote boolean DEFAULT false,p_source text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.mp3v1_gallery%ROWTYPE; a jsonb; q int; d date:=(now() AT TIME ZONE 'UTC')::date;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
 PERFORM 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
 PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
 a:=public.mp3x_command(p_actor,'availability','{}');
 IF a->>'commercial' IS DISTINCT FROM 'true' OR a->>'available' IS DISTINCT FROM 'true' OR NOT EXISTS(SELECT 1 FROM public.mp3x_links WHERE owner_id=p_actor AND id=p_id AND state='active' AND original_url=p_url) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF p_op='reserve' THEN
  IF p_slot IS NULL OR p_slot NOT BETWEEN 1 AND 8 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  INSERT INTO public.mp3v1_upload_quota(owner_id,day,count) VALUES(p_actor,d,1) ON CONFLICT(owner_id) DO UPDATE SET day=d,count=CASE WHEN mp3v1_upload_quota.day=d THEN mp3v1_upload_quota.count+1 ELSE 1 END WHERE mp3v1_upload_quota.day<>d OR mp3v1_upload_quota.count<32 RETURNING count INTO q;
  IF q IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  RETURN '{"ok":true}';
 END IF;
 INSERT INTO public.mp3v1_gallery(link_id,owner_id,original_url) VALUES(p_id,p_actor,p_url) ON CONFLICT(link_id) DO UPDATE SET original_url=EXCLUDED.original_url,slots='{}',remote_slots='{}',remote_sources='{}',price=NULL WHERE mp3v1_gallery.original_url<>EXCLUDED.original_url AND mp3v1_gallery.owner_id=p_actor;
 SELECT * INTO r FROM public.mp3v1_gallery WHERE link_id=p_id AND owner_id=p_actor AND original_url=p_url FOR UPDATE;
 IF p_op='record' AND p_slot BETWEEN 1 AND 8 AND (NOT p_remote OR p_source IS NOT NULL AND char_length(p_source)<=2048 AND p_source ~ '^https://') THEN
  UPDATE public.mp3v1_gallery SET slots=CASE WHEN p_slot=ANY(r.slots) THEN r.slots ELSE array_append(r.slots,p_slot) END,remote_slots=CASE WHEN p_remote THEN array_append(array_remove(r.remote_slots,p_slot),p_slot) ELSE array_remove(r.remote_slots,p_slot) END,remote_sources=CASE WHEN p_remote THEN r.remote_sources||jsonb_build_object(p_slot::text,p_source) ELSE r.remote_sources-p_slot::text END,updated_at=now() WHERE link_id=p_id;
 ELSIF p_op='order' AND p_slots IS NOT NULL AND cardinality(p_slots)<=8 AND p_slots <@ r.slots AND cardinality(p_slots)=(SELECT count(DISTINCT x) FROM unnest(p_slots) x) THEN
  UPDATE public.mp3v1_gallery SET slots=p_slots,remote_slots=ARRAY(SELECT x FROM unnest(r.remote_slots) x WHERE x=ANY(p_slots)),remote_sources=COALESCE((SELECT jsonb_object_agg(k,v) FROM jsonb_each(r.remote_sources) AS e(k,v) WHERE k=ANY(ARRAY(SELECT x::text FROM unnest(p_slots) x))),'{}'::jsonb),updated_at=now() WHERE link_id=p_id;
 ELSIF p_op='price' AND (p_price IS NULL OR char_length(p_price) BETWEEN 1 AND 60) THEN
  UPDATE public.mp3v1_gallery SET price=p_price,updated_at=now() WHERE link_id=p_id;
 ELSE RETURN '{"ok":false,"code":"invalid"}'; END IF;
 RETURN '{"ok":true}';
END $$;
REVOKE ALL ON FUNCTION public.mp3v1_gallery_command(uuid,uuid,text,text,integer,integer[],text,boolean,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3v1_gallery_command(uuid,uuid,text,text,integer,integer[],text,boolean,text) TO service_role;
COMMIT;
