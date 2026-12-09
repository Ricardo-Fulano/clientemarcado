-- B75.4B: pilot only. Execute in full. No changes to existing permissions or payment.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $$ BEGIN IF to_regprocedure('public.mp3f_command(uuid,text,jsonb)') IS NULL OR to_regprocedure('public.mp3f_can_read(uuid,public.mp3f_posts)') IS NULL OR to_regclass('public.mp3x_links') IS NULL THEN RAISE EXCEPTION 'Instale os blocos anteriores'; END IF; END $$;
CREATE TABLE IF NOT EXISTS public.mp3f_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid NOT NULL, post_id uuid UNIQUE REFERENCES public.mp3f_posts(id) ON DELETE SET NULL,
 bytes integer NOT NULL CHECK(bytes BETWEEN 1 AND 512000), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mp3f_media_actor_idx ON public.mp3f_media(actor);
CREATE TABLE IF NOT EXISTS public.mp3f_products (
 post_id uuid PRIMARY KEY REFERENCES public.mp3f_posts(id) ON DELETE CASCADE, link_id uuid NOT NULL REFERENCES public.mp3x_links(id) ON DELETE CASCADE,
 title text NOT NULL, original_url text NOT NULL, marketplace text NOT NULL
);
ALTER TABLE public.mp3f_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp3f_products ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3f_media,public.mp3f_products FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('mp3-feed-pilot','mp3-feed-pilot',false,512000,ARRAY['image/jpeg']) ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp3-feed-pilot' AND NOT public AND file_size_limit=512000 AND allowed_mime_types=ARRAY['image/jpeg']) THEN RAISE EXCEPTION 'Bucket divergente'; END IF; END $$;
DROP POLICY IF EXISTS mp3_feed_pilot_isolation ON storage.objects;
CREATE POLICY mp3_feed_pilot_isolation ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id<>'mp3-feed-pilot') WITH CHECK(bucket_id<>'mp3-feed-pilot');
DO $guard$ DECLARE h text; BEGIN SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) INTO h FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp3f_media_command(uuid,text,jsonb)'); IF h IS NOT NULL AND h<>'e3cbc19b14fb5fc477856810330afcbe' THEN RAISE EXCEPTION 'Funcao media divergente: %',h; END IF; END $guard$;
CREATE OR REPLACE FUNCTION public.mp3f_media_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
 r jsonb; p public.mp3f_posts%ROWTYPE; m public.mp3f_media%ROWTYPE; l public.mp3x_links%ROWTYPE; pid uuid; mid uuid; lid uuid; mgr boolean; internal boolean; commercial boolean; media_allowed boolean; result jsonb; n int;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR p_data->>'community' IS NOT NULL OR NOT public.mp3f_eligible(p_actor,NULL) THEN RETURN denied; END IF;
 mgr:=EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled AND can_admin);
 internal:=EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno');
 commercial:=internal AND COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false);
 media_allowed:=internal AND EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended);
 IF p_op='options' THEN RETURN jsonb_build_object('ok',true,'image',media_allowed,'commercial',commercial,'items',CASE WHEN commercial THEN COALESCE((SELECT jsonb_agg(to_jsonb(z)) FROM (SELECT id,title,marketplace FROM public.mp3x_links WHERE owner_id=p_actor AND state='active' AND marketplace IN ('shopee','tiktok','mercadolivre') ORDER BY updated_at DESC LIMIT 100) z),'[]'::jsonb) ELSE '[]'::jsonb END); END IF;
 IF p_op IN ('reserve','create') THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0));
  IF NOT public.mp3f_eligible(p_actor,NULL) THEN RETURN denied; END IF;
  internal:=EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno');
  commercial:=internal AND COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false);
  media_allowed:=internal AND EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended);
 END IF;
 IF p_op='reserve' THEN
  IF NOT media_allowed OR p_data->'rights' IS DISTINCT FROM 'true'::jsonb THEN RETURN denied; END IF;
  IF COALESCE(p_data->>'bytes','') !~ '^[0-9]{1,6}$' THEN RETURN invalid; END IF; n:=(p_data->>'bytes')::int;
  IF n NOT BETWEEN 1 AND 512000 THEN RETURN invalid; END IF;
  -- Persistent reservations count even on upload failure until confirmed cleanup. Global pilot ceiling.
  IF (SELECT count(*) FROM public.mp3f_media WHERE actor=p_actor)>=20 OR (SELECT count(*) FROM public.mp3f_media)>=200 THEN RETURN limited; END IF;
  INSERT INTO public.mp3f_media(actor,bytes) VALUES(p_actor,n) RETURNING id INTO mid; RETURN jsonb_build_object('ok',true,'id',mid);
 END IF;
 IF p_op='create' THEN
  IF p_data->>'mediaId' IS NOT NULL THEN
   IF NOT media_allowed THEN RETURN denied; END IF; mid:=(p_data->>'mediaId')::uuid;
   SELECT * INTO m FROM public.mp3f_media WHERE id=mid AND actor=p_actor AND post_id IS NULL FOR UPDATE; IF NOT FOUND THEN RETURN denied; END IF;
   IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='mp3-feed-pilot' AND name=mid::text) THEN RETURN denied; END IF;
  END IF;
  IF p_data->>'productId' IS NOT NULL THEN
   IF NOT commercial OR p_data->'productConsent' IS DISTINCT FROM 'true'::jsonb THEN RETURN denied; END IF;
   lid:=(p_data->>'productId')::uuid; SELECT * INTO l FROM public.mp3x_links WHERE id=lid AND owner_id=p_actor AND state='active' AND marketplace IN ('shopee','tiktok','mercadolivre'); IF NOT FOUND THEN RETURN denied; END IF;
  END IF;
  r:=public.mp3f_command(p_actor,'create',p_data - 'mediaId' - 'productId' - 'productConsent'); IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF; pid:=(r->>'id')::uuid;
  IF mid IS NOT NULL THEN UPDATE public.mp3f_media SET post_id=pid WHERE id=mid; END IF;
  IF lid IS NOT NULL THEN INSERT INTO public.mp3f_products(post_id,link_id,title,original_url,marketplace) VALUES(pid,l.id,l.title,l.original_url,l.marketplace); END IF;
  RETURN r;
 END IF;
 IF p_op='readImage' THEN
  SELECT * INTO p FROM public.mp3f_posts WHERE id=(p_data->>'id')::uuid AND community_id IS NULL; IF NOT FOUND OR p.state='removed' THEN RETURN denied; END IF;
  IF NOT public.mp3f_can_read(p_actor,p) AND NOT (mgr AND p.state='pending' AND public.mp3f_eligible(p.author,NULL) AND NOT public.mp3f_blocked(p_actor,p.author)) THEN RETURN denied; END IF;
  SELECT * INTO m FROM public.mp3f_media WHERE post_id=p.id; IF NOT FOUND THEN RETURN denied; END IF;
  INSERT INTO public.mp3f_budget(actor,day,kind,amount) VALUES(p_actor,(now() AT TIME ZONE 'UTC')::date,'imageRead',1) ON CONFLICT(actor,day,kind) DO UPDATE SET amount=public.mp3f_budget.amount+1 WHERE public.mp3f_budget.amount<600 RETURNING amount INTO n; IF n IS NULL THEN RETURN limited; END IF;
  RETURN jsonb_build_object('ok',true,'id',m.id,'bytes',m.bytes);
 END IF;
 IF p_op IN ('list','queue') THEN
  r:=public.mp3f_command(p_actor,p_op,p_data); IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF;
  SELECT COALESCE(jsonb_agg(e.item || jsonb_build_object('has_image',EXISTS(SELECT 1 FROM public.mp3f_media mm WHERE mm.post_id=(e.item->>'id')::uuid),'product',(SELECT jsonb_build_object('title',a.title,'url',a.original_url,'marketplace',a.marketplace) FROM public.mp3f_products a JOIN public.mp3x_links ll ON ll.id=a.link_id JOIN public.mp3f_posts pp ON pp.id=a.post_id WHERE a.post_id=(e.item->>'id')::uuid AND NOT public.mp3f_blocked(p_actor,pp.author) AND ll.owner_id=pp.author AND ll.state='active' AND ll.original_url=a.original_url AND ll.title=a.title AND ll.marketplace=a.marketplace AND public.mp3c_plan(pp.author) IN ('loja','essencial'))) ORDER BY e.ord),'[]'::jsonb) INTO result FROM jsonb_array_elements(r->'items') WITH ORDINALITY AS e(item,ord);
  RETURN jsonb_set(r,'{items}',result);
 END IF;
 RETURN invalid;
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp3f_media_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3f_media_command(uuid,text,jsonb) TO service_role;
COMMIT;
