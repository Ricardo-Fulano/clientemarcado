BEGIN;
-- A separate private bucket avoids relaxing the image bucket. 20 allocated slots per actor.
CREATE TABLE IF NOT EXISTS public.mp3v2_video_slots(owner_id uuid NOT NULL,link_id uuid NOT NULL,original_url text NOT NULL,ready boolean NOT NULL DEFAULT false,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(owner_id,link_id));
CREATE TABLE IF NOT EXISTS public.mp3v2_video_quota(owner_id uuid PRIMARY KEY,day date NOT NULL,count integer NOT NULL CHECK(count BETWEEN 1 AND 12));
ALTER TABLE public.mp3v2_video_quota ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3v2_video_quota FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.mp3v2_video_quota TO service_role;
ALTER TABLE public.mp3v2_video_slots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3v2_video_slots FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.mp3v2_video_slots TO service_role;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('mp3-commerce-video','mp3-commerce-video',false,3145728,ARRAY['video/mp4']) ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp3-commerce-video' AND NOT public AND file_size_limit=3145728 AND allowed_mime_types=ARRAY['video/mp4']) THEN RAISE EXCEPTION 'Bucket divergente'; END IF; END $$;
DROP POLICY IF EXISTS mp3v2_video_isolation ON storage.objects;
CREATE POLICY mp3v2_video_isolation ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id<>'mp3-commerce-video') WITH CHECK(bucket_id<>'mp3-commerce-video');
CREATE OR REPLACE FUNCTION public.mp3v2_video_command(p_actor uuid,p_id uuid,p_url text,p_op text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb; q integer; d date:=(now() AT TIME ZONE 'UTC')::date;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
 a:=public.mp3x_command(p_actor,'availability','{}');
 IF a->>'commercial' IS DISTINCT FROM 'true' OR a->>'available' IS DISTINCT FROM 'true' OR NOT EXISTS(SELECT 1 FROM public.mp3x_links WHERE owner_id=p_actor AND id=p_id AND state='active' AND original_url=p_url) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF p_op='reserve' THEN
  IF NOT EXISTS(SELECT 1 FROM public.mp3v2_video_slots WHERE owner_id=p_actor AND link_id=p_id) AND (SELECT count(*) FROM public.mp3v2_video_slots WHERE owner_id=p_actor)>=20 THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp3v2_video_quota(owner_id,day,count) VALUES(p_actor,d,1) ON CONFLICT(owner_id) DO UPDATE SET day=d,count=CASE WHEN mp3v2_video_quota.day=d THEN mp3v2_video_quota.count+1 ELSE 1 END WHERE mp3v2_video_quota.day<>d OR mp3v2_video_quota.count<12 RETURNING count INTO q;
  IF q IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp3v2_video_slots(owner_id,link_id,original_url) VALUES(p_actor,p_id,p_url) ON CONFLICT(owner_id,link_id) DO UPDATE SET original_url=EXCLUDED.original_url,ready=false,updated_at=now();
 ELSIF p_op='record' THEN
  UPDATE public.mp3v2_video_slots SET ready=true,updated_at=now() WHERE owner_id=p_actor AND link_id=p_id AND original_url=p_url;IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 ELSIF p_op='remove' THEN
  UPDATE public.mp3v2_video_slots SET ready=false,updated_at=now() WHERE owner_id=p_actor AND link_id=p_id;
 ELSE RETURN '{"ok":false,"code":"invalid"}'; END IF;
 RETURN '{"ok":true}';
END $$;
REVOKE ALL ON FUNCTION public.mp3v2_video_command(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3v2_video_command(uuid,uuid,text,text) TO service_role;
COMMIT;
