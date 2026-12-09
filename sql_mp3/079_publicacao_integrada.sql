-- B79: additive pilot; no original functions or buckets are replaced.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $$ BEGIN IF to_regprocedure('public.mp3f_media_command(uuid,text,jsonb)') IS NULL OR to_regclass('public.mp3v1_gallery') IS NULL OR to_regclass('public.mp3f_products') IS NULL THEN RAISE EXCEPTION 'B79: dependencias ausentes'; END IF; END $$;
DO $$ DECLARE h text; BEGIN SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) INTO h FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp3f_media_command(uuid,text,jsonb)'); IF h IS DISTINCT FROM 'e3cbc19b14fb5fc477856810330afcbe' THEN RAISE EXCEPTION 'B79: funcao media divergente: %',h; END IF; END $$;
CREATE TABLE IF NOT EXISTS public.mp3f_b79_covers (
 post_id uuid PRIMARY KEY REFERENCES public.mp3f_products(post_id) ON DELETE CASCADE,
 slot integer NOT NULL CHECK(slot BETWEEN 1 AND 8), remote boolean NOT NULL, source text,
 sha256 text NOT NULL CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 CHECK((remote AND source IS NOT NULL AND char_length(source)<=2048) OR (NOT remote AND source IS NULL))
);
ALTER TABLE public.mp3f_b79_covers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp3f_b79_covers FROM PUBLIC,anon,authenticated,service_role;
-- Only called after existing Feed access checks. A stale link, changed title or removed slot fails closed.
CREATE OR REPLACE FUNCTION public.mp3f_b79_cover(p_post uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('slot',c.slot,'remote',c.remote,'source',c.source,'sha256',c.sha256,'original',l.original_url,'owner',l.owner_id,'link',l.id)
 FROM public.mp3f_b79_covers c JOIN public.mp3f_products f ON f.post_id=c.post_id
 JOIN public.mp3f_posts p ON p.id=f.post_id JOIN public.mp3x_links l ON l.id=f.link_id AND l.owner_id=p.author AND l.state='active' AND l.original_url=f.original_url AND l.title=f.title AND l.marketplace=f.marketplace
 JOIN public.mp3v1_gallery g ON g.link_id=l.id AND g.owner_id=l.owner_id AND g.original_url=l.original_url
 WHERE c.post_id=p_post AND p.community_id IS NULL AND p.state IN ('pending','active','rejected') AND public.mp3c_plan(p.author) IN ('loja','essencial') AND c.slot=ANY(g.slots) AND c.remote=(c.slot=ANY(g.remote_slots)) AND c.source IS NOT DISTINCT FROM (g.remote_sources->>(c.slot::text));
$$;
REVOKE ALL ON FUNCTION public.mp3f_b79_cover(uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp3f_b79_media_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
 r jsonb; p public.mp3f_posts%ROWTYPE; m public.mp3f_media%ROWTYPE; l public.mp3x_links%ROWTYPE; pid uuid; mid uuid; lid uuid; mgr boolean; internal boolean; commercial boolean; media_allowed boolean; result jsonb; n int; cover jsonb;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR p_data->>'community' IS NOT NULL OR NOT public.mp3f_eligible(p_actor,NULL) THEN RETURN denied; END IF;
 mgr:=EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled AND can_admin);
 internal:=EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno');
 commercial:=internal AND COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false);
 media_allowed:=internal AND EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended);
 IF p_op='options' THEN RETURN jsonb_build_object('ok',true,'image',media_allowed,'commercial',commercial,'items',CASE WHEN commercial THEN COALESCE((SELECT jsonb_agg(to_jsonb(z)) FROM (SELECT ll.id,ll.title,ll.marketplace,ll.body,g.price,ll.original_url AS "coverOriginal",g.remote_sources->>(g.slots[1]::text) AS "coverRemoteSource",COALESCE(cardinality(g.slots)>0,false) AS cover,COALESCE(g.slots[1]=ANY(g.remote_slots),false) AS "coverRemote" FROM public.mp3x_links ll LEFT JOIN public.mp3v1_gallery g ON g.link_id=ll.id AND g.owner_id=ll.owner_id AND g.original_url=ll.original_url WHERE ll.owner_id=p_actor AND ll.state='active' ORDER BY ll.updated_at DESC LIMIT 100) z),'[]'::jsonb) ELSE '[]'::jsonb END); END IF;
 IF p_op='coverSource' THEN
  IF NOT commercial OR NOT media_allowed THEN RETURN denied; END IF;
  SELECT jsonb_build_object('slot',g.slots[1],'remote',g.slots[1]=ANY(g.remote_slots),'source',g.remote_sources->>(g.slots[1]::text),'original',ll.original_url,'owner',ll.owner_id,'link',ll.id) INTO cover
  FROM public.mp3x_links ll JOIN public.mp3v1_gallery g ON g.link_id=ll.id AND g.owner_id=ll.owner_id AND g.original_url=ll.original_url
  WHERE ll.id=(p_data->>'productId')::uuid AND ll.owner_id=p_actor AND ll.state='active' AND cardinality(g.slots)>0;
  IF cover IS NULL THEN RETURN denied; END IF; RETURN jsonb_build_object('ok',true,'cover',cover);
 END IF;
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
   lid:=(p_data->>'productId')::uuid; SELECT * INTO l FROM public.mp3x_links WHERE id=lid AND owner_id=p_actor AND state='active'; IF NOT FOUND THEN RETURN denied; END IF;
  END IF;
  IF p_data->>'coverHash' IS NOT NULL THEN
   IF NOT commercial OR NOT media_allowed OR lid IS NULL OR mid IS NOT NULL OR p_data->'coverConsent' IS DISTINCT FROM 'true'::jsonb OR (p_data->>'coverHash') !~ '^[0-9a-f]{64}$' THEN RETURN denied; END IF;
   SELECT jsonb_build_object('slot',g.slots[1],'remote',g.slots[1]=ANY(g.remote_slots),'source',g.remote_sources->>(g.slots[1]::text),'original',l.original_url,'owner',l.owner_id,'link',l.id) INTO cover FROM public.mp3v1_gallery g WHERE g.link_id=l.id AND g.owner_id=p_actor AND g.original_url=l.original_url AND cardinality(g.slots)>0 FOR SHARE;
   IF cover IS NULL OR cover IS DISTINCT FROM p_data->'cover' THEN RETURN denied; END IF;
  END IF;
  r:=public.mp3f_command(p_actor,'create',p_data - 'mediaId' - 'productId' - 'productConsent' - 'cover' - 'coverHash' - 'coverConsent'); IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF; pid:=(r->>'id')::uuid;
  IF mid IS NOT NULL THEN UPDATE public.mp3f_media SET post_id=pid WHERE id=mid; END IF;
  IF lid IS NOT NULL THEN INSERT INTO public.mp3f_products(post_id,link_id,title,original_url,marketplace) VALUES(pid,l.id,l.title,l.original_url,l.marketplace); END IF;
  IF cover IS NOT NULL THEN INSERT INTO public.mp3f_b79_covers(post_id,slot,remote,source,sha256) VALUES(pid,(cover->>'slot')::int,(cover->>'remote')::boolean,cover->>'source',p_data->>'coverHash'); END IF;
  RETURN r;
 END IF;
 IF p_op IN ('readImage','recheckCover') THEN
  SELECT * INTO p FROM public.mp3f_posts WHERE id=(p_data->>'id')::uuid AND community_id IS NULL; IF NOT FOUND OR p.state='removed' THEN RETURN denied; END IF;
  IF NOT public.mp3f_can_read(p_actor,p) AND NOT (mgr AND p.state='pending' AND public.mp3f_eligible(p.author,NULL) AND NOT public.mp3f_blocked(p_actor,p.author)) THEN RETURN denied; END IF;
  SELECT * INTO m FROM public.mp3f_media WHERE post_id=p.id;
  IF NOT FOUND THEN
   SELECT public.mp3f_b79_cover(p.id) INTO cover; IF cover IS NULL THEN RETURN denied; END IF;
  END IF;
  IF p_op='recheckCover' THEN IF cover IS NULL THEN RETURN denied; END IF; RETURN jsonb_build_object('ok',true,'cover',cover); END IF;
  INSERT INTO public.mp3f_budget(actor,day,kind,amount) VALUES(p_actor,(now() AT TIME ZONE 'UTC')::date,'imageRead',1) ON CONFLICT(actor,day,kind) DO UPDATE SET amount=public.mp3f_budget.amount+1 WHERE public.mp3f_budget.amount<600 RETURNING amount INTO n; IF n IS NULL THEN RETURN limited; END IF;
  IF cover IS NOT NULL THEN RETURN jsonb_build_object('ok',true,'cover',cover); END IF; RETURN jsonb_build_object('ok',true,'id',m.id,'bytes',m.bytes);
 END IF;
 IF p_op IN ('list','queue') THEN
  r:=public.mp3f_command(p_actor,p_op,p_data); IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF;
  SELECT COALESCE(jsonb_agg(e.item || jsonb_build_object('has_image',(EXISTS(SELECT 1 FROM public.mp3f_media mm WHERE mm.post_id=(e.item->>'id')::uuid) OR public.mp3f_b79_cover((e.item->>'id')::uuid) IS NOT NULL),'product',(SELECT jsonb_build_object('title',a.title,'url',a.original_url,'marketplace',a.marketplace,'price',g.price) FROM public.mp3f_products a JOIN public.mp3x_links ll ON ll.id=a.link_id JOIN public.mp3f_posts pp ON pp.id=a.post_id LEFT JOIN public.mp3v1_gallery g ON g.link_id=ll.id AND g.owner_id=ll.owner_id AND g.original_url=ll.original_url WHERE a.post_id=(e.item->>'id')::uuid AND NOT public.mp3f_blocked(p_actor,pp.author) AND ll.owner_id=pp.author AND ll.state='active' AND ll.original_url=a.original_url AND ll.title=a.title AND ll.marketplace=a.marketplace AND public.mp3c_plan(pp.author) IN ('loja','essencial'))) ORDER BY e.ord),'[]'::jsonb) INTO result FROM jsonb_array_elements(r->'items') WITH ORDINALITY AS e(item,ord);
  RETURN jsonb_set(r,'{items}',result);
 END IF;
 RETURN invalid;
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp3f_b79_media_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3f_b79_media_command(uuid,text,jsonb) TO service_role;
COMMIT;
