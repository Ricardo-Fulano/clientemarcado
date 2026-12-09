-- B80A: collective discovery of explicitly authorized product metadata only.
-- No public access, storage, media, affiliate URL, or private collection export.
BEGIN;
CREATE TABLE IF NOT EXISTS public.mp80a_sources (
 link_id uuid PRIMARY KEY REFERENCES public.mp3x_links(id) ON DELETE CASCADE,
 ref_id uuid NOT NULL REFERENCES public.mp3x_refs(id) ON DELETE CASCADE,
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 host text NOT NULL CHECK(host IN ('amazon.com.br','www.amazon.com.br','shopee.com.br','www.shopee.com.br','produto.mercadolivre.com.br')),
 fingerprint text NOT NULL CHECK(fingerprint ~ '^[a-f0-9]{64}$'),
 consent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mp80a_sources_ref_idx ON public.mp80a_sources(ref_id,link_id);
CREATE INDEX IF NOT EXISTS mp80a_sources_owner_idx ON public.mp80a_sources(owner_id);
CREATE INDEX IF NOT EXISTS mp80a_sources_fts_idx ON public.mp80a_sources USING gin(to_tsvector('simple'::regconfig,title));
CREATE TABLE IF NOT EXISTS public.mp80a_limits (
 actor_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 minute bigint NOT NULL,
 amount integer NOT NULL CHECK(amount BETWEEN 1 AND 30)
);
ALTER TABLE public.mp80a_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp80a_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mp80a_sources,public.mp80a_limits FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp80a_fingerprint(p_url text) RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_url,'UTF8')),'hex')
$$;
REVOKE ALL ON FUNCTION public.mp80a_fingerprint(text) FROM PUBLIC,anon,authenticated,service_role;
-- Remove consent whenever the actual product identity/title changes or it is archived.
-- Collection edits alone do not remove consent. Restoration never re-publishes automatically.
CREATE OR REPLACE FUNCTION public.mp80a_invalidate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.state IS DISTINCT FROM OLD.state OR NEW.original_url IS DISTINCT FROM OLD.original_url OR NEW.title IS DISTINCT FROM OLD.title OR NEW.ref_id IS DISTINCT FROM OLD.ref_id OR NEW.country IS DISTINCT FROM OLD.country OR NEW.marketplace IS DISTINCT FROM OLD.marketplace OR NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
  DELETE FROM public.mp80a_sources WHERE link_id=OLD.id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mp80a_invalidate() FROM PUBLIC,anon,authenticated,service_role;
DROP TRIGGER IF EXISTS mp80a_invalidate ON public.mp3x_links;
CREATE TRIGGER mp80a_invalidate AFTER UPDATE OF state,original_url,title,ref_id,country,marketplace,owner_id ON public.mp3x_links FOR EACH ROW EXECUTE FUNCTION public.mp80a_invalidate();
CREATE OR REPLACE FUNCTION public.mp80a_command(p_actor uuid,p_op text,p_data jsonb,p_hosts text[]) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE l public.mp3x_links%ROWTYPE; rid uuid; q text; after_id uuid; result jsonb; n integer; moment bigint; selected_host text;
 denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}';
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR p_op IS NULL THEN RETURN denied; END IF;
 -- Allow withdrawal even if the account has lost commercial eligibility.
 IF p_op='withdraw' THEN
  DELETE FROM public.mp80a_sources WHERE owner_id=p_actor AND link_id=(p_data->>'id')::uuid;
  RETURN '{"ok":true,"listed":false}'::jsonb;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled) OR NOT COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) THEN RETURN denied; END IF;
 moment:=floor(extract(epoch FROM clock_timestamp())/60)::bigint;
 INSERT INTO public.mp80a_limits(actor_id,minute,amount) VALUES(p_actor,moment,1)
 ON CONFLICT(actor_id) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp80a_limits.minute=EXCLUDED.minute THEN mp80a_limits.amount+1 ELSE 1 END
 WHERE mp80a_limits.minute<>EXCLUDED.minute OR mp80a_limits.amount<30 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'::jsonb; END IF;
 IF p_op='search' THEN
  q:=btrim(p_data->>'q');after_id:=(p_data->>'after')::uuid;
  IF q IS NULL OR char_length(q) NOT BETWEEN 2 AND 80 OR coalesce(cardinality(p_hosts),0)=0 THEN RETURN invalid; END IF;
  -- At most 21 results. No counts, private links, creator IDs, prices or photos.
  SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb) INTO result FROM (
   SELECT DISTINCT ON (r.id) r.id,s.title,r.marketplace,r.country
   FROM public.mp80a_sources s JOIN public.mp3x_links l ON l.id=s.link_id AND l.owner_id=s.owner_id AND l.ref_id=s.ref_id
   JOIN public.mp3x_refs r ON r.id=s.ref_id JOIN public.mp3c_pilot p ON p.user_id=s.owner_id AND p.enabled
   WHERE s.host=ANY(p_hosts) AND l.state='active' AND l.title=s.title AND l.country=r.country AND l.marketplace=r.marketplace AND public.mp80a_fingerprint(l.original_url)=s.fingerprint
   AND public.mp3c_plan(s.owner_id) IN ('loja','essencial') AND (after_id IS NULL OR r.id>after_id)
   AND to_tsvector('simple'::regconfig,s.title) @@ plainto_tsquery('simple'::regconfig,q)
   ORDER BY r.id,s.link_id LIMIT 21
  ) a;
  RETURN jsonb_build_object('ok',true,'items',result);
 END IF;
 IF p_op NOT IN ('status','publish') THEN RETURN invalid; END IF;
 SELECT * INTO l FROM public.mp3x_links WHERE id=(p_data->>'id')::uuid AND owner_id=p_actor FOR UPDATE;
 IF NOT FOUND THEN RETURN denied; END IF;
 IF p_op='status' THEN RETURN jsonb_build_object('ok',true,'listed',EXISTS(SELECT 1 FROM public.mp80a_sources WHERE link_id=l.id AND owner_id=p_actor AND host=ANY(p_hosts) AND l.state='active')); END IF;
 selected_host:=p_data->>'host';
 IF l.state<>'active' OR p_data->'rights' IS DISTINCT FROM 'true'::jsonb OR l.original_url IS DISTINCT FROM p_data->>'url' OR l.title IS DISTINCT FROM p_data->>'title' OR l.country IS DISTINCT FROM p_data->>'country' OR l.marketplace IS DISTINCT FROM p_data->>'market' OR selected_host IS NULL OR NOT COALESCE(selected_host=ANY(p_hosts),false) THEN RETURN denied; END IF;
 SELECT id INTO rid FROM public.mp3x_refs WHERE id=l.ref_id AND marketplace=l.marketplace AND country=l.country AND external_id=p_data->>'external';
 IF NOT FOUND THEN RETURN denied; END IF;
 INSERT INTO public.mp80a_sources(link_id,ref_id,owner_id,title,host,fingerprint) VALUES(l.id,rid,p_actor,l.title,selected_host,public.mp80a_fingerprint(l.original_url))
 ON CONFLICT(link_id) DO UPDATE SET ref_id=EXCLUDED.ref_id,owner_id=EXCLUDED.owner_id,title=EXCLUDED.title,host=EXCLUDED.host,fingerprint=EXCLUDED.fingerprint,consent_at=now();
 RETURN '{"ok":true,"listed":true}'::jsonb;
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp80a_command(uuid,text,jsonb,text[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp80a_command(uuid,text,jsonb,text[]) TO service_role;
COMMIT;
