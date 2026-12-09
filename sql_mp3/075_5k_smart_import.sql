-- B75.5K additive migration. Run after B58-B63 and B75.5H. No publication.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS mp3k_links_owner_id_idx ON public.mp3x_links(owner_id,id);
CREATE TABLE IF NOT EXISTS public.mp3k_product_details (
 link_id uuid PRIMARY KEY,
 owner_id uuid NOT NULL,
 original_url text NOT NULL CHECK(octet_length(original_url)<=2048),
 details jsonb NOT NULL CHECK(jsonb_typeof(details)='object' AND details->>'provider'='shopee' AND details->>'region'='BR' AND details->>'currency'='BRL' AND octet_length(details::text)<=8192),
 rights_version text NOT NULL CHECK(rights_version='B75.5K-v1'),
 accepted_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(owner_id,link_id) REFERENCES public.mp3x_links(owner_id,id) ON DELETE CASCADE
);
ALTER TABLE public.mp3k_product_details ADD COLUMN IF NOT EXISTS custom_image boolean NOT NULL DEFAULT false;
ALTER TABLE public.mp3k_product_details ADD COLUMN IF NOT EXISTS custom_image_rights_at timestamptz;
ALTER TABLE public.mp3k_product_details ADD COLUMN IF NOT EXISTS custom_image_public_at timestamptz;
CREATE TABLE IF NOT EXISTS public.mp3k_quota (
 bucket timestamptz PRIMARY KEY,
 amount integer NOT NULL CHECK(amount BETWEEN 1 AND 20)
);
ALTER TABLE public.mp3k_quota ADD COLUMN IF NOT EXISTS blocked_until timestamptz;
ALTER TABLE public.mp3k_product_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp3k_quota ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mp3k_product_details,public.mp3k_quota FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp3k_guard(p_actor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial') AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled) AND EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno'),false)
$$;
CREATE OR REPLACE FUNCTION public.mp3k_reserve(p_actor uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE bucketnow timestamptz:=date_trunc('hour',now(),'UTC');
BEGIN
 IF NOT public.mp3k_guard(p_actor) THEN RETURN false; END IF;
 -- One global budget (20/h), deliberately conservative while there is only one pilot.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3k-shopee-global',0));
 DELETE FROM public.mp3k_quota WHERE bucket<bucketnow-interval '2 days';
 IF EXISTS(SELECT 1 FROM public.mp3k_quota WHERE blocked_until>now()) THEN RETURN false; END IF;
 INSERT INTO public.mp3k_quota(bucket,amount) VALUES(bucketnow,1)
 ON CONFLICT(bucket) DO UPDATE SET amount=mp3k_quota.amount+1 WHERE mp3k_quota.amount<20;
 RETURN FOUND;
END $$;
CREATE OR REPLACE FUNCTION public.mp3k_pause(p_actor uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.mp3k_guard(p_actor) THEN RETURN false; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3k-shopee-global',0));
 INSERT INTO public.mp3k_quota(bucket,amount,blocked_until) VALUES(date_trunc('hour',now(),'UTC'),1,now()+interval '5 minutes') ON CONFLICT(bucket) DO UPDATE SET blocked_until=EXCLUDED.blocked_until;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.mp3k_pause(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3k_pause(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.mp3k_save(p_actor uuid,p_url text,p_title text,p_collection uuid,p_details jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_id uuid; v_state text; v_result jsonb; v_existing boolean:=false;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
 PERFORM 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
 PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
 IF NOT public.mp3k_guard(p_actor) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF p_url IS NULL OR p_url !~ '^https://' OR octet_length(p_url)>2048 OR p_title IS NULL OR char_length(p_title) NOT BETWEEN 1 AND 120 OR p_details IS NULL OR jsonb_typeof(p_details)<>'object' OR octet_length(p_details::text)>8192 OR p_details->>'provider' IS DISTINCT FROM 'shopee' OR p_details->>'region' IS DISTINCT FROM 'BR' OR p_details->>'currency' IS DISTINCT FROM 'BRL' OR NOT COALESCE(p_details->>'shopId' ~ '^[1-9][0-9]{0,18}$',false) OR NOT COALESCE(p_details->>'itemId' ~ '^[1-9][0-9]{0,18}$',false) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 IF p_collection IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp3x_collections WHERE owner_id=p_actor AND id=p_collection) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT id,state INTO v_id,v_state FROM public.mp3x_links WHERE owner_id=p_actor AND original_url=p_url AND country='BR';
 IF FOUND THEN
   IF v_state<>'active' THEN RETURN '{"ok":false,"code":"archived"}'; END IF;
   v_existing:=true;
   -- Same exact URL only. Never rewrite an affiliate link, title or existing collection.
 ELSE
   v_result:=public.mp3x_command(p_actor,'save',jsonb_build_object('id',NULL,'collection',p_collection,'catalog',NULL,'campaignItem',NULL,'title',p_title,'body','','country','BR','url',p_url,'market','shopee','externalId',(p_details->>'shopId')||':'||(p_details->>'itemId'),'rights',true));
   IF v_result->>'ok' IS DISTINCT FROM 'true' THEN RETURN v_result; END IF;
   v_id:=(v_result->>'id')::uuid;
 END IF;
 INSERT INTO public.mp3k_product_details(link_id,owner_id,original_url,details,rights_version) VALUES(v_id,p_actor,p_url,p_details,'B75.5K-v1')
 ON CONFLICT(link_id) DO UPDATE SET custom_image=CASE WHEN mp3k_product_details.original_url=EXCLUDED.original_url AND mp3k_product_details.details->>'shopId'=EXCLUDED.details->>'shopId' AND mp3k_product_details.details->>'itemId'=EXCLUDED.details->>'itemId' THEN mp3k_product_details.custom_image ELSE false END,original_url=EXCLUDED.original_url,details=EXCLUDED.details,accepted_at=now() WHERE mp3k_product_details.owner_id=p_actor;
 RETURN jsonb_build_object('ok',true,'id',v_id,'existing',v_existing,'otherLink',EXISTS(SELECT 1 FROM public.mp3k_product_details d JOIN public.mp3x_links l ON l.id=d.link_id AND l.owner_id=d.owner_id AND l.original_url=d.original_url WHERE d.owner_id=p_actor AND d.link_id<>v_id AND d.details->>'shopId'=p_details->>'shopId' AND d.details->>'itemId'=p_details->>'itemId'));
END $$;
CREATE OR REPLACE FUNCTION public.mp3k_details(p_actor uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN NOT public.mp3k_guard(p_actor) THEN '[]'::jsonb ELSE COALESCE((SELECT jsonb_agg(jsonb_build_object('id',d.link_id,'details',d.details,'customImage',d.custom_image)) FROM public.mp3k_product_details d JOIN public.mp3x_links l ON l.owner_id=d.owner_id AND l.id=d.link_id AND l.original_url=d.original_url AND l.country='BR' WHERE d.owner_id=p_actor),'[]'::jsonb) END
$$;
REVOKE ALL ON FUNCTION public.mp3k_guard(uuid),public.mp3k_reserve(uuid),public.mp3k_save(uuid,text,text,uuid,jsonb),public.mp3k_details(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3k_guard(uuid),public.mp3k_reserve(uuid),public.mp3k_save(uuid,text,text,uuid,jsonb),public.mp3k_details(uuid) TO service_role;
-- Private replacement images: only the service can access the bucket; fixed per-link path.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('mp3-commerce-pilot','mp3-commerce-pilot',false,1048576,ARRAY['image/webp']) ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp3-commerce-pilot' AND NOT public AND file_size_limit=1048576 AND allowed_mime_types=ARRAY['image/webp']) THEN RAISE EXCEPTION 'B75.5K bucket divergent'; END IF; END $$;
DROP POLICY IF EXISTS mp3k_storage_isolation ON storage.objects;
CREATE POLICY mp3k_storage_isolation ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id<>'mp3-commerce-pilot') WITH CHECK(bucket_id<>'mp3-commerce-pilot');
CREATE OR REPLACE FUNCTION public.mp3k_image(p_actor uuid,p_link uuid,p_record boolean DEFAULT false,p_publish boolean DEFAULT false) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.mp3k_guard(p_actor) OR NOT EXISTS(SELECT 1 FROM public.mp3k_product_details d JOIN public.mp3x_links l ON l.owner_id=d.owner_id AND l.id=d.link_id AND l.original_url=d.original_url AND l.country='BR' WHERE d.owner_id=p_actor AND l.id=p_link AND l.state='active') THEN RETURN false; END IF;
 IF p_publish THEN
  UPDATE public.mp3k_product_details SET custom_image_public_at=now() WHERE owner_id=p_actor AND link_id=p_link AND custom_image;
 ELSIF p_record THEN
  UPDATE public.mp3k_product_details SET custom_image=true,custom_image_rights_at=now() WHERE owner_id=p_actor AND link_id=p_link;
 ELSE
  RETURN true;
 END IF;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.mp3k_image(uuid,uuid,boolean,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3k_image(uuid,uuid,boolean,boolean) TO service_role;
COMMIT;
