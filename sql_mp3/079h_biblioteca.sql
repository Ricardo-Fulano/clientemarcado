-- B79H: shared immutable snapshots. No changes to existing link attribution or public bucket.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='mp3-commerce-v1' AND NOT public AND file_size_limit=307200) OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='mp3v1_isolation' AND permissive='RESTRICTIVE' AND cmd='ALL' AND 'anon'=ANY(roles) AND 'authenticated'=ANY(roles) AND qual LIKE '%mp3-commerce-v1%' AND with_check LIKE '%mp3-commerce-v1%') THEN RAISE EXCEPTION 'B79H: bucket ou isolamento divergente'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.mp79h_offers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), community_id uuid NOT NULL,
 contributor uuid REFERENCES auth.users(id) ON DELETE SET NULL, source_link uuid REFERENCES public.mp3x_links(id) ON DELETE SET NULL,
 ref_id uuid NOT NULL REFERENCES public.mp3x_refs(id) ON DELETE RESTRICT, host text NOT NULL CHECK(host ~ '^[a-z0-9.-]{1,253}$'),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120), state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','active','closed')),
 hashes text[] NOT NULL DEFAULT '{}', source_revision timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(community_id,ref_id,host), CHECK(cardinality(hashes)<=8)
);
CREATE TABLE IF NOT EXISTS public.mp79h_refs (
 link_id uuid NOT NULL REFERENCES public.mp3v1_gallery(link_id) ON DELETE CASCADE,
 owner_id uuid NOT NULL, original_url text NOT NULL, slot int NOT NULL CHECK(slot BETWEEN 1 AND 8),
 offer_id uuid NOT NULL REFERENCES public.mp79h_offers(id) ON DELETE RESTRICT,
 path text NOT NULL CHECK(path ~ '^b79h/[0-9a-f-]{36}/[0-9a-f]{64}\.webp$'),
 PRIMARY KEY(link_id,slot), FOREIGN KEY(owner_id,link_id) REFERENCES public.mp3x_links(owner_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS mp79h_refs_owner ON public.mp79h_refs(owner_id,link_id);
CREATE INDEX IF NOT EXISTS mp79h_refs_offer ON public.mp79h_refs(offer_id);
ALTER TABLE public.mp79h_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp79h_refs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp79h_offers,public.mp79h_refs FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT ON public.mp79h_refs TO service_role;
-- Remove obsolete references on order/URL changes. Replacing an individual photo goes through the wrapper below.
CREATE OR REPLACE FUNCTION public.mp79h_prune_refs() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 DELETE FROM public.mp79h_refs r WHERE r.link_id=NEW.link_id AND (r.owner_id<>NEW.owner_id OR r.original_url<>NEW.original_url OR NOT(r.slot=ANY(NEW.slots)) OR r.slot=ANY(NEW.remote_slots));
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mp79h_prune_refs() FROM PUBLIC,anon,authenticated,service_role;
DROP TRIGGER IF EXISTS mp79h_prune_refs ON public.mp3v1_gallery;
CREATE TRIGGER mp79h_prune_refs AFTER UPDATE ON public.mp3v1_gallery FOR EACH ROW EXECUTE FUNCTION public.mp79h_prune_refs();
CREATE OR REPLACE FUNCTION public.mp79h_record(p_actor uuid,p_id uuid,p_url text,p_slot int,p_remote boolean,p_source text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 result:=public.mp3v1_gallery_command(p_actor,p_id,p_url,'record',p_slot,NULL,NULL,p_remote,p_source);
 IF result->'ok'='true'::jsonb THEN DELETE FROM public.mp79h_refs WHERE owner_id=p_actor AND link_id=p_id AND original_url=p_url AND slot=p_slot; END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.mp79h_record(uuid,uuid,text,int,boolean,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp79h_record(uuid,uuid,text,int,boolean,text) TO service_role;
CREATE OR REPLACE FUNCTION public.mp79h_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb; l public.mp3x_links%ROWTYPE; g public.mp3v1_gallery%ROWTYPE; o public.mp79h_offers%ROWTYPE; rid uuid; cid uuid; oid uuid; h text; v_hashes text[]; pathtext text; n int; idx int; denied constant jsonb:='{"ok":false,"code":"denied"}';
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 IF p_op NOT IN ('communities','lookup','reserve','commit','adopt','close') THEN RETURN denied; END IF;
 IF p_op NOT IN ('communities','lookup') THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
  PERFORM 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
  PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
 END IF;
 a:=public.mp3x_command(p_actor,'availability','{}');
 IF a->>'available' IS DISTINCT FROM 'true' OR a->>'commercial' IS DISTINCT FROM 'true' THEN RETURN denied; END IF;
 IF p_op='communities' THEN
  RETURN jsonb_build_object('ok',true,'communities',COALESCE((SELECT jsonb_agg(to_jsonb(z)) FROM (SELECT c.id,c.name FROM public.mp3c_members m JOIN public.mp3c_communities c ON c.id=m.community_id WHERE m.user_id=p_actor AND m.state='active' ORDER BY c.name LIMIT 50) z),'[]'::jsonb),'own',COALESCE((SELECT jsonb_agg(to_jsonb(z)) FROM (SELECT f.id,f.source_link AS link,c.name AS community,f.state FROM public.mp79h_offers f LEFT JOIN public.mp3c_communities c ON c.id=f.community_id WHERE f.contributor=p_actor AND f.state IN ('active','pending') ORDER BY f.created_at DESC LIMIT 20) z),'[]'::jsonb));
 END IF;
 IF p_op='lookup' THEN
  SELECT id INTO rid FROM public.mp3x_refs WHERE marketplace=p_data->>'market' AND country=p_data->>'country' AND external_id=p_data->>'external';
  RETURN jsonb_build_object('ok',true,'offers',COALESCE((SELECT jsonb_agg(to_jsonb(z)) FROM (SELECT f.id,c.name AS community,f.title,cardinality(f.hashes) AS count,'b79h/'||f.community_id::text||'/'||f.hashes[1]||'.webp' AS cover_path FROM public.mp79h_offers f JOIN public.mp3c_members m ON m.community_id=f.community_id AND m.user_id=p_actor AND m.state='active' JOIN public.mp3c_communities c ON c.id=f.community_id JOIN public.mp3c_members s ON s.community_id=f.community_id AND s.user_id=f.contributor AND s.state='active' JOIN public.mp3c_pilot p ON p.user_id=f.contributor AND p.enabled WHERE f.ref_id=rid AND f.host=p_data->>'host' AND f.state='active' AND public.mp3c_plan(f.contributor) IN ('loja','essencial') ORDER BY f.created_at DESC LIMIT 5) z),'[]'::jsonb));
 END IF;
 IF p_op='close' THEN
  UPDATE public.mp79h_offers SET state='closed' WHERE id=(p_data->>'offer')::uuid AND contributor=p_actor AND state IN ('active','pending');
  IF NOT FOUND THEN RETURN denied; END IF; RETURN '{"ok":true}';
 END IF;
 SELECT * INTO l FROM public.mp3x_links WHERE id=(p_data->>'link')::uuid AND owner_id=p_actor AND state='active' AND original_url=p_data->>'url' FOR UPDATE;
 IF NOT FOUND OR l.ref_id IS NULL OR p_data->>'host' IS NULL THEN RETURN denied; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.mp3x_refs r WHERE r.id=l.ref_id AND r.marketplace=p_data->>'market' AND r.country=l.country AND r.external_id=p_data->>'external') THEN RETURN denied; END IF;
 IF p_data->'rights' IS DISTINCT FROM 'true'::jsonb THEN RETURN denied; END IF;
 SELECT * INTO g FROM public.mp3v1_gallery WHERE link_id=l.id AND owner_id=p_actor AND original_url=l.original_url FOR UPDATE;
 IF p_op IN ('reserve','commit') THEN
  cid:=(p_data->>'community')::uuid;
  PERFORM 1 FROM public.mp3c_communities WHERE id=cid FOR UPDATE; IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM 1 FROM public.mp3c_members WHERE community_id=cid AND user_id=p_actor AND state='active' FOR SHARE; IF NOT FOUND THEN RETURN denied; END IF;
  IF g.link_id IS NULL OR cardinality(g.slots)=0 OR cardinality(g.remote_slots)>0 OR EXISTS(SELECT 1 FROM public.mp79h_refs WHERE link_id=l.id) THEN RETURN denied; END IF;
  IF p_op='reserve' THEN
   SELECT * INTO o FROM public.mp79h_offers WHERE community_id=cid AND ref_id=l.ref_id AND host=p_data->>'host';
   IF FOUND THEN RETURN jsonb_build_object('ok',false,'code','duplicate'); END IF;
   IF (SELECT count(*) FROM public.mp79h_offers WHERE community_id=cid)>=100 OR (SELECT count(*) FROM public.mp79h_offers WHERE contributor=p_actor)>=20 THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
   INSERT INTO public.mp79h_offers(community_id,contributor,source_link,ref_id,host,title,source_revision) VALUES(cid,p_actor,l.id,l.ref_id,p_data->>'host',l.title,g.updated_at) RETURNING id INTO oid;
   RETURN jsonb_build_object('ok',true,'id',oid,'slots',g.slots);
  END IF;
  SELECT * INTO o FROM public.mp79h_offers WHERE id=(p_data->>'offer')::uuid AND community_id=cid AND contributor=p_actor AND source_link=l.id AND ref_id=l.ref_id AND host=p_data->>'host' AND state='pending' FOR UPDATE;
  IF NOT FOUND OR o.source_revision IS DISTINCT FROM g.updated_at OR jsonb_typeof(p_data->'hashes') IS DISTINCT FROM 'array' THEN RETURN denied; END IF;
  IF jsonb_array_length(p_data->'hashes') NOT BETWEEN 1 AND 8 THEN RETURN denied; END IF;
  SELECT array_agg(x ORDER BY ord) INTO v_hashes FROM jsonb_array_elements_text(p_data->'hashes') WITH ORDINALITY e(x,ord);
  IF cardinality(v_hashes) IS DISTINCT FROM cardinality(g.slots) OR EXISTS(SELECT 1 FROM unnest(v_hashes) x WHERE x !~ '^[0-9a-f]{64}$') THEN RETURN denied; END IF;
  FOREACH h IN ARRAY v_hashes LOOP
   pathtext:='b79h/'||cid::text||'/'||h||'.webp';
   IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='mp3-commerce-v1' AND name=pathtext) THEN RETURN denied; END IF;
  END LOOP;
  UPDATE public.mp79h_offers SET state='active',hashes=v_hashes WHERE id=o.id;
  RETURN jsonb_build_object('ok',true,'id',o.id,'count',cardinality(v_hashes));
 END IF;
 SELECT * INTO o FROM public.mp79h_offers WHERE id=(p_data->>'offer')::uuid AND ref_id=l.ref_id AND host=p_data->>'host' AND state='active' FOR SHARE;
 IF NOT FOUND OR cardinality(o.hashes)=0 THEN RETURN denied; END IF;
 PERFORM 1 FROM public.mp3c_members WHERE community_id=o.community_id AND user_id=p_actor AND state='active' FOR SHARE; IF NOT FOUND THEN RETURN denied; END IF;
 PERFORM 1 FROM public.mp3c_members WHERE community_id=o.community_id AND user_id=o.contributor AND state='active' FOR SHARE; IF NOT FOUND THEN RETURN denied; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=o.contributor AND enabled) OR COALESCE(public.mp3c_plan(o.contributor) IN ('loja','essencial'),false)=false THEN RETURN denied; END IF;
 IF g.link_id IS NOT NULL AND cardinality(g.slots)>0 THEN
  IF cardinality(g.slots)=cardinality(o.hashes) AND (SELECT count(*) FROM public.mp79h_refs WHERE link_id=l.id AND owner_id=p_actor AND original_url=l.original_url AND offer_id=o.id)=cardinality(o.hashes) THEN RETURN jsonb_build_object('ok',true,'count',cardinality(o.hashes)); END IF;
  RETURN '{"ok":false,"code":"duplicate"}';
 END IF;
 FOREACH h IN ARRAY o.hashes LOOP
  IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='mp3-commerce-v1' AND name='b79h/'||o.community_id::text||'/'||h||'.webp') THEN RETURN denied; END IF;
 END LOOP;
 INSERT INTO public.mp3v1_gallery(link_id,owner_id,original_url,slots,remote_slots,remote_sources) VALUES(l.id,p_actor,l.original_url,ARRAY(SELECT generate_series(1,cardinality(o.hashes))),'{}','{}')
 ON CONFLICT(link_id) DO UPDATE SET original_url=EXCLUDED.original_url,slots=EXCLUDED.slots,remote_slots='{}',remote_sources='{}',updated_at=now();
 DELETE FROM public.mp79h_refs WHERE link_id=l.id;
 FOR idx IN 1..cardinality(o.hashes) LOOP
  INSERT INTO public.mp79h_refs(link_id,owner_id,original_url,slot,offer_id,path) VALUES(l.id,p_actor,l.original_url,idx,o.id,'b79h/'||o.community_id::text||'/'||o.hashes[idx]||'.webp');
 END LOOP;
 RETURN jsonb_build_object('ok',true,'count',cardinality(o.hashes));
END $$;
REVOKE ALL ON FUNCTION public.mp79h_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp79h_command(uuid,text,jsonb) TO service_role;
DO $$ DECLARE h text; BEGIN SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) INTO h FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp3f_b79_cover(uuid)'); IF h IS NULL OR h NOT IN ('b080f5da35dd89cade5a6c9142b446f8','847d4604e90c39306dcc8180fcd77e55') THEN RAISE EXCEPTION 'B79H: helper de capa divergente: %',h; END IF; END $$;
CREATE OR REPLACE FUNCTION public.mp3f_b79_cover(p_post uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('slot',c.slot,'remote',c.remote,'source',c.source,'sha256',c.sha256,'original',l.original_url,'owner',l.owner_id,'link',l.id,'sharedPath',sr.path)
 FROM public.mp3f_b79_covers c JOIN public.mp3f_products f ON f.post_id=c.post_id
 JOIN public.mp3f_posts p ON p.id=f.post_id JOIN public.mp3x_links l ON l.id=f.link_id AND l.owner_id=p.author AND l.state='active' AND l.original_url=f.original_url AND l.title=f.title AND l.marketplace=f.marketplace
 JOIN public.mp3v1_gallery g ON g.link_id=l.id AND g.owner_id=l.owner_id AND g.original_url=l.original_url
 LEFT JOIN public.mp79h_refs sr ON sr.link_id=l.id AND sr.owner_id=l.owner_id AND sr.original_url=l.original_url AND sr.slot=c.slot AND NOT c.remote
 WHERE c.post_id=p_post AND p.community_id IS NULL AND p.state IN ('pending','active','rejected') AND public.mp3c_plan(p.author) IN ('loja','essencial') AND c.slot=ANY(g.slots) AND c.remote=(c.slot=ANY(g.remote_slots)) AND c.source IS NOT DISTINCT FROM (g.remote_sources->>(c.slot::text));
$$;
REVOKE ALL ON FUNCTION public.mp3f_b79_cover(uuid) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
