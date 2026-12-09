-- B105: private bookmarks and optional folders; no modifications to legacy tables or RPCs.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp102_shared_item(uuid,uuid,boolean)') IS NULL OR to_regprocedure('public.mp103c_destination(uuid,text)') IS NULL THEN RAISE EXCEPTION 'B105 exige B102 e B103C instalados'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.mp105_folders (
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 id uuid NOT NULL DEFAULT gen_random_uuid(), name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 60),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(actor_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS mp105_folder_name ON public.mp105_folders(actor_id,lower(btrim(name)));
CREATE TABLE IF NOT EXISTS public.mp105_marks (
 actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 post_id uuid NOT NULL REFERENCES public.mp88_group_posts(id) ON DELETE CASCADE,
 saved boolean NOT NULL DEFAULT true, folder_id uuid,
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(actor_id,post_id),
 FOREIGN KEY(actor_id,folder_id) REFERENCES public.mp105_folders(actor_id,id),
 CHECK(saved OR folder_id IS NULL)
);
CREATE INDEX IF NOT EXISTS mp105_marks_folder ON public.mp105_marks(actor_id,folder_id) WHERE saved;
ALTER TABLE public.mp105_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp105_marks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp105_folders,public.mp105_marks FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp105_collection(p_actor uuid,p_op text,p_data jsonb,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE gate jsonb; rows jsonb; folders jsonb; marks jsonb; rid uuid; fid uuid; nm text; keep boolean; term text; cat text; market_filter text; offst integer;
BEGIN
 IF p_actor IS NULL OR p_op NOT IN ('meta','list','set','create','delete') OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
 gate:=public.mp88_group_command(p_actor,'list','{"q":"","category":"all","offset":0,"market":"all"}'::jsonb,p_admin);
 IF gate->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN gate; END IF;
 IF p_op IN ('set','create','delete') THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp105:'||p_actor::text,0));
 END IF;
 IF p_op='create' THEN
  nm:=btrim(p_data->>'name'); IF nm IS NULL OR length(nm) NOT BETWEEN 1 AND 60 OR nm ~ '[[:cntrl:]]' THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  SELECT id INTO fid FROM public.mp105_folders WHERE actor_id=p_actor AND lower(btrim(name))=lower(nm);
  IF fid IS NULL THEN
   IF (SELECT count(*) FROM public.mp105_folders WHERE actor_id=p_actor)>=30 THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
   INSERT INTO public.mp105_folders(actor_id,name) VALUES(p_actor,nm) RETURNING id INTO fid;
  END IF;
 ELSIF p_op='delete' THEN
  fid:=(p_data->>'folderId')::uuid;
  IF NOT EXISTS(SELECT 1 FROM public.mp105_folders WHERE actor_id=p_actor AND id=fid) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  UPDATE public.mp105_marks SET folder_id=NULL,updated_at=now() WHERE actor_id=p_actor AND folder_id=fid;
  DELETE FROM public.mp105_folders WHERE actor_id=p_actor AND id=fid;
 ELSIF p_op='set' THEN
  rid:=(p_data->>'id')::uuid; keep:=(p_data->>'saved')::boolean; fid:=NULLIF(p_data->>'folderId','')::uuid;
  IF rid IS NULL OR keep IS NULL OR (NOT keep AND fid IS NOT NULL) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF keep AND coalesce((p_data->>'keepFolder')::boolean,false) THEN SELECT folder_id INTO fid FROM public.mp105_marks WHERE actor_id=p_actor AND post_id=rid AND saved; END IF;
  IF fid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp105_folders WHERE actor_id=p_actor AND id=fid) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.mp88_group_posts p LEFT JOIN public.mp105_marks b ON b.actor_id=p_actor AND b.post_id=p.id LEFT JOIN public.mp88_group_own o ON o.actor_id=p_actor AND o.post_id=p.id WHERE p.id=rid AND p.withdrawn_at IS NULL AND p.market IN ('shopee','mercadolivre','tiktok') AND NOT p.title_pending AND p.image IS NOT NULL AND (p.price IS NOT NULL OR (p.price_min IS NOT NULL AND p.price_max IS NOT NULL)) AND (p.expires>now()-interval '7 days' OR b.post_id IS NOT NULL OR o.post_id IS NOT NULL)) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  IF (SELECT count(*) FROM public.mp105_marks WHERE actor_id=p_actor)>=1000 AND NOT EXISTS(SELECT 1 FROM public.mp105_marks WHERE actor_id=p_actor AND post_id=rid) THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp105_marks(actor_id,post_id,saved,folder_id) VALUES(p_actor,rid,keep,fid) ON CONFLICT(actor_id,post_id) DO UPDATE SET saved=EXCLUDED.saved,folder_id=EXCLUDED.folder_id,updated_at=now();
 ELSIF p_op='list' THEN
  term:=coalesce(p_data->>'q',''); cat:=coalesce(p_data->>'category','all'); market_filter:=coalesce(p_data->>'market','all'); offst:=coalesce((p_data->>'offset')::integer,0); fid:=NULLIF(p_data->>'folderId','')::uuid;
  IF length(term)>80 OR term ~ '[[:cntrl:]]' OR offst NOT BETWEEN 0 AND 5000 OR cat NOT IN ('all','home','fashion','beauty','tech','baby','sports','pets','auto','other') OR market_filter NOT IN ('all','shopee','mercadolivre','tiktok') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF fid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp105_folders WHERE actor_id=p_actor AND id=fid) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created DESC,x.id),'[]'::jsonb) INTO rows FROM (
   SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.price_min,p.price_max,p.previous,p.created,p.expires,p.title_pending,p.image,o.url AS "ownUrl",o.coupon,(p.publisher_id=p_actor OR coalesce(p_admin,false)) AS "canRemove"
   FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor LEFT JOIN public.mp105_marks b ON b.post_id=p.id AND b.actor_id=p_actor
   WHERE p.market IN ('shopee','mercadolivre','tiktok') AND p.withdrawn_at IS NULL AND NOT p.title_pending AND p.image IS NOT NULL AND (p.price IS NOT NULL OR (p.price_min IS NOT NULL AND p.price_max IS NOT NULL))
    AND coalesce(b.saved,o.post_id IS NOT NULL) AND (fid IS NULL OR b.folder_id=fid) AND (market_filter='all' OR p.market=market_filter) AND (cat='all' OR p.category=cat) AND (term='' OR to_tsvector('simple'::regconfig,p.title) @@ plainto_tsquery('simple'::regconfig,term))
   ORDER BY p.created DESC,p.id LIMIT 21 OFFSET offst)x;
 END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY lower(name),id),'[]'::jsonb) INTO folders FROM public.mp105_folders WHERE actor_id=p_actor;
 SELECT coalesce(jsonb_object_agg(post_id::text,jsonb_build_object('saved',saved,'folderId',folder_id)),'{}'::jsonb) INTO marks FROM public.mp105_marks WHERE actor_id=p_actor;
 RETURN (CASE WHEN p_op='list' THEN gate ELSE '{}'::jsonb END)||jsonb_build_object('ok',true,'collection_version',105,'shared_version',101,'folders',folders,'marks',marks,'folderId',fid)||CASE WHEN p_op='list' THEN jsonb_build_object('items',rows) ELSE '{}'::jsonb END;
EXCEPTION WHEN data_exception OR check_violation OR not_null_violation THEN RETURN '{"ok":false,"code":"invalid"}';
END $$;
REVOKE ALL ON FUNCTION public.mp105_collection(uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp105_collection(uuid,text,jsonb,boolean) TO service_role;
COMMIT;
SELECT jsonb_build_object('b105',true,'rpc_anon',has_function_privilege('anon','public.mp105_collection(uuid,text,jsonb,boolean)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp105_collection(uuid,text,jsonb,boolean)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp105_collection(uuid,text,jsonb,boolean)','EXECUTE')) AS b105_verificacao;
