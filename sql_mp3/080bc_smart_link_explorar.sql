-- B80B/C: identity-assisted import and explicitly public offer discovery.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
ALTER TABLE public.mp80a_sources ADD COLUMN IF NOT EXISTS public_offers boolean NOT NULL DEFAULT false;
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
  -- At most 21 results. No counts, private links, creator IDs, prices or photos; authorized identity only.
  SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb) INTO result FROM (
   SELECT DISTINCT ON (r.id) r.id,s.title,r.marketplace,r.country,r.external_id AS external,s.host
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
 IF p_op='status' THEN RETURN jsonb_build_object('ok',true,'listed',EXISTS(SELECT 1 FROM public.mp80a_sources WHERE link_id=l.id AND owner_id=p_actor AND host=ANY(p_hosts) AND l.state='active'),'publicOffers',COALESCE((SELECT public_offers FROM public.mp80a_sources WHERE link_id=l.id AND owner_id=p_actor AND host=ANY(p_hosts) AND l.state='active'),false)); END IF;
 selected_host:=p_data->>'host';
 IF l.state<>'active' OR p_data->'rights' IS DISTINCT FROM 'true'::jsonb OR l.original_url IS DISTINCT FROM p_data->>'url' OR l.title IS DISTINCT FROM p_data->>'title' OR l.country IS DISTINCT FROM p_data->>'country' OR l.marketplace IS DISTINCT FROM p_data->>'market' OR selected_host IS NULL OR NOT COALESCE(selected_host=ANY(p_hosts),false) THEN RETURN denied; END IF;
 SELECT id INTO rid FROM public.mp3x_refs WHERE id=l.ref_id AND marketplace=l.marketplace AND country=l.country AND external_id=p_data->>'external';
 IF NOT FOUND THEN RETURN denied; END IF;
 INSERT INTO public.mp80a_sources(link_id,ref_id,owner_id,title,host,fingerprint,public_offers) VALUES(l.id,rid,p_actor,l.title,selected_host,public.mp80a_fingerprint(l.original_url),COALESCE(p_data->'publicOffers'='true'::jsonb,false))
 ON CONFLICT(link_id) DO UPDATE SET ref_id=EXCLUDED.ref_id,owner_id=EXCLUDED.owner_id,title=EXCLUDED.title,host=EXCLUDED.host,fingerprint=EXCLUDED.fingerprint,public_offers=EXCLUDED.public_offers,consent_at=now();
 RETURN jsonb_build_object('ok',true,'listed',true,'publicOffers',COALESCE(p_data->'publicOffers'='true'::jsonb,false));
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp80a_command(uuid,text,jsonb,text[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp80a_command(uuid,text,jsonb,text[]) TO service_role;

CREATE INDEX IF NOT EXISTS mp80c_product_link_idx ON public.mp3f_products(link_id,post_id);
CREATE OR REPLACE FUNCTION public.mp80c_search(p_actor uuid,p_q text,p_after uuid,p_hosts text[]) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; rows jsonb; tick timestamptz; q text;
BEGIN
 q:=btrim(p_q);
 IF q IS NULL OR char_length(q) NOT BETWEEN 2 AND 80 OR q ~ '[[:cntrl:]]' OR COALESCE(cardinality(p_hosts),0)=0 THEN RETURN '{"ok":false,"code":"invalid"}'::jsonb; END IF;
 IF p_actor IS NOT NULL AND public.mp3c_plan(p_actor) IS NULL THEN RETURN '{"ok":false,"code":"denied"}'::jsonb; END IF;
 -- Reuse existing global public discovery circuit breaker; no personal identifiers stored.
 tick:=date_trunc('minute',clock_timestamp());
 INSERT INTO public.mp3e_public_budget(singleton,minute,amount) VALUES(true,tick,1)
 ON CONFLICT(singleton) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp3e_public_budget.minute=EXCLUDED.minute THEN mp3e_public_budget.amount+1 ELSE 1 END
 WHERE mp3e_public_budget.minute<>EXCLUDED.minute OR mp3e_public_budget.amount<300 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'::jsonb; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(z) ORDER BY z.id),'[]'::jsonb) INTO rows FROM (
  SELECT DISTINCT ON (l.id) l.id,s.title,r.marketplace,r.country,r.external_id AS external,fp.original_url AS url,v.slug,left(coalesce(nullif(v.nome_negocio,''),v.slug),120) AS name
  FROM public.mp80a_sources s
  JOIN public.mp3x_links l ON l.id=s.link_id AND l.owner_id=s.owner_id AND l.ref_id=s.ref_id
  JOIN public.mp3x_refs r ON r.id=s.ref_id
  JOIN public.mp3f_products fp ON fp.link_id=l.id AND fp.original_url=l.original_url AND fp.title=l.title AND fp.marketplace=l.marketplace
  JOIN public.mp3f_posts p ON p.id=fp.post_id AND p.author=l.owner_id
  JOIN public.mp3e_profiles ep ON ep.user_id=l.owner_id AND ep.visible AND NOT ep.suspended
  JOIN public.perfis_publicos v ON v.user_id=l.owner_id
  WHERE s.public_offers AND p.community_id IS NULL AND p.state='active' AND p.discoverable AND p.kind='product'
   AND s.host=ANY(p_hosts) AND l.state='active' AND l.title=s.title AND l.country=r.country AND l.marketplace=r.marketplace AND public.mp80a_fingerprint(l.original_url)=s.fingerprint
   AND public.mp3f_eligible(l.owner_id,NULL) AND public.mp3c_plan(l.owner_id) IN ('loja','essencial')
   AND v.slug ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'
   AND (p_actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.mp3e_blocks b WHERE (b.actor=p_actor AND b.target=l.owner_id) OR (b.target=p_actor AND b.actor=l.owner_id)))
   AND (p_after IS NULL OR l.id>p_after) AND to_tsvector('simple'::regconfig,s.title) @@ plainto_tsquery('simple'::regconfig,q)
  ORDER BY l.id,p.id LIMIT 21
 ) z;
 RETURN jsonb_build_object('ok',true,'items',rows);
END $$;
REVOKE ALL ON FUNCTION public.mp80c_search(uuid,text,uuid,text[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp80c_search(uuid,text,uuid,text[]) TO service_role;
COMMIT;
