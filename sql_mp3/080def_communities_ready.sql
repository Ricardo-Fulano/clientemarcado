-- B80DEF: additive metadata, legacy permission checks, public clubs with explicit consent.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
ALTER TABLE public.mp3c_communities ADD COLUMN IF NOT EXISTS public_club boolean NOT NULL DEFAULT false;
ALTER TABLE public.mp3c_materials ADD COLUMN IF NOT EXISTS material_type text NOT NULL DEFAULT 'general' CHECK(material_type IN ('general','prompt','caption','banner','video','document','product'));
ALTER TABLE public.mp3c_materials ADD COLUMN IF NOT EXISTS reuse_text boolean NOT NULL DEFAULT false;
ALTER TABLE public.mp3c_materials ADD COLUMN IF NOT EXISTS public_offer boolean NOT NULL DEFAULT false;
-- Legacy edits must never accidentally retain a previous publication consent.
CREATE OR REPLACE FUNCTION public.mp80def_reset_consent() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 NEW.material_type:='general'; NEW.reuse_text:=false; NEW.public_offer:=false; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mp80def_reset_consent() FROM PUBLIC,anon,authenticated,service_role;
DROP TRIGGER IF EXISTS mp80def_reset_consent ON public.mp3c_materials;
CREATE TRIGGER mp80def_reset_consent BEFORE UPDATE OF title,body,url,kind,category_id ON public.mp3c_materials FOR EACH ROW EXECUTE FUNCTION public.mp80def_reset_consent();
CREATE INDEX IF NOT EXISTS mp80def_clubs_idx ON public.mp3c_communities(id) WHERE open_access AND public_club;
CREATE INDEX IF NOT EXISTS mp80def_offers_idx ON public.mp3c_materials(community_id,id) WHERE state='active' AND public_offer;
CREATE OR REPLACE FUNCTION public.mp80def_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d jsonb; cid uuid; mid uuid; c public.mp3c_communities%ROWTYPE; mt text; reusable boolean; pub boolean; n integer; day_now date;
 denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}';
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR p_op IS NULL THEN RETURN denied; END IF;
 IF p_op='club' THEN
  cid:=(p_data->>'id')::uuid;
  IF jsonb_typeof(p_data->'enabled') IS DISTINCT FROM 'boolean' THEN RETURN invalid; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('mp3c-actor:'||p_actor::text,0));
  PERFORM 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE; IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
  SELECT * INTO c FROM public.mp3c_communities WHERE id=cid AND owner_id=p_actor FOR UPDATE;
  IF NOT FOUND OR NOT c.open_access OR public.mp3c_plan(p_actor) IS DISTINCT FROM 'essencial' OR NOT EXISTS(SELECT 1 FROM public.mp3c_members WHERE community_id=cid AND user_id=p_actor AND role='owner' AND state='active') THEN RETURN denied; END IF;
  day_now:=(now() AT TIME ZONE 'UTC')::date;
  INSERT INTO public.mp3c_quota(actor_id,day,kind,amount) VALUES(p_actor,day_now,'write',1) ON CONFLICT(actor_id,day,kind) DO UPDATE SET amount=mp3c_quota.amount+1 WHERE mp3c_quota.amount<60 RETURNING amount INTO n;
  IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  UPDATE public.mp3c_communities SET public_club=(p_data->>'enabled')::boolean WHERE id=cid;
  IF NOT (p_data->>'enabled')::boolean THEN UPDATE public.mp3c_materials SET public_offer=false WHERE community_id=cid AND public_offer; END IF;
  INSERT INTO public.mp3c_audit(community_id,actor_id,action,target_id) VALUES(cid,p_actor,'update',cid);
  RETURN jsonb_build_object('ok',true,'id',cid);
 END IF;
 IF p_op='material' THEN
  mt:=COALESCE(p_data->>'materialType','general'); reusable:=COALESCE(p_data->'reuse'='true'::jsonb,false); pub:=COALESCE(p_data->'publicOffer'='true'::jsonb,false); cid:=(p_data->>'id')::uuid;
  IF mt NOT IN ('general','prompt','caption','banner','video','document','product') OR (p_data->>'kind'='notice' AND (mt<>'general' OR reusable OR pub)) OR (reusable AND mt NOT IN ('prompt','caption')) OR (mt IN ('prompt','caption') AND COALESCE(btrim(p_data->>'body'),'')='') OR (mt IN ('banner','video','document','product') AND COALESCE(p_data->>'url','')='') OR (pub AND mt<>'product') THEN RETURN invalid; END IF;
  IF pub AND NOT EXISTS(SELECT 1 FROM public.mp3c_communities z JOIN public.mp3x_links l ON l.owner_id=z.owner_id JOIN public.mp80a_sources s ON s.link_id=l.id AND s.owner_id=l.owner_id AND s.ref_id=l.ref_id WHERE z.id=cid AND z.owner_id=p_actor AND z.open_access AND z.public_club AND s.public_offers AND l.state='active' AND l.original_url=p_data->>'url' AND public.mp80a_fingerprint(l.original_url)=s.fingerprint AND l.title=s.title AND l.country='BR') THEN RETURN denied; END IF;
  d:=public.mp3c_command(p_actor,p_op,p_data-'materialType'-'reuse'-'publicOffer');
  IF d->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN d; END IF;
  mid:=(d->>'id')::uuid;
  UPDATE public.mp3c_materials SET material_type=mt,reuse_text=reusable,public_offer=pub WHERE id=mid AND community_id=cid AND state='active';
  RETURN d;
 END IF;
 d:=public.mp3c_command(p_actor,p_op,p_data);
 IF d->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN d; END IF;
 IF p_op='availability' THEN RETURN d||jsonb_build_object('ready',true); END IF;
 IF p_op='detail' THEN
  cid:=(d->>'id')::uuid;
  RETURN d||jsonb_build_object('ready',true,'public_club',COALESCE((SELECT public_club FROM public.mp3c_communities WHERE id=cid),false),'materials',COALESCE((SELECT jsonb_agg(a.item||jsonb_build_object('material_type',m.material_type,'reuse_text',m.reuse_text,'public_offer',m.public_offer) ORDER BY a.ord) FROM jsonb_array_elements(d->'materials') WITH ORDINALITY a(item,ord) JOIN public.mp3c_materials m ON m.id=(a.item->>'id')::uuid AND m.community_id=cid AND m.state='active'),'[]'::jsonb));
 END IF;
 RETURN d;
EXCEPTION WHEN invalid_text_representation THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp80def_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp80def_command(uuid,text,jsonb) TO service_role;
-- No member lists, private folders, private text, raw private URLs or user identifiers in public results.
CREATE OR REPLACE FUNCTION public.mp80def_public(p_id uuid,p_after uuid,p_hosts text[]) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; tick timestamptz; info jsonb; rows jsonb;
BEGIN
 tick:=date_trunc('minute',clock_timestamp());
 INSERT INTO public.mp3e_public_budget(singleton,minute,amount) VALUES(true,tick,1) ON CONFLICT(singleton) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp3e_public_budget.minute=EXCLUDED.minute THEN mp3e_public_budget.amount+1 ELSE 1 END WHERE mp3e_public_budget.minute<>EXCLUDED.minute OR mp3e_public_budget.amount<300 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 IF p_id IS NULL THEN
 SELECT COALESCE(jsonb_agg(to_jsonb(z) ORDER BY z.id),'[]') INTO rows FROM (SELECT c.id,c.name,c.description FROM public.mp3c_communities c JOIN public.mp3c_pilot p ON p.user_id=c.owner_id AND p.enabled WHERE c.open_access AND c.public_club AND public.mp3c_plan(c.owner_id)='essencial' AND (p_after IS NULL OR c.id>p_after) ORDER BY c.id LIMIT 21) z;
 RETURN jsonb_build_object('ok',true,'items',rows);
 END IF;
 SELECT jsonb_build_object('id',c.id,'name',c.name,'description',c.description) INTO info FROM public.mp3c_communities c JOIN public.mp3c_pilot p ON p.user_id=c.owner_id AND p.enabled WHERE c.id=p_id AND c.open_access AND c.public_club AND public.mp3c_plan(c.owner_id)='essencial';
 IF info IS NULL THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT COALESCE(jsonb_agg(to_jsonb(z) ORDER BY z.id),'[]') INTO rows FROM (
 SELECT DISTINCT ON (m.id) m.id,s.title,l.original_url AS url,r.marketplace,r.country,r.external_id AS external FROM public.mp3c_materials m JOIN public.mp3c_communities c ON c.id=m.community_id AND c.open_access AND c.public_club JOIN public.mp3x_links l ON l.owner_id=c.owner_id AND l.original_url=m.url JOIN public.mp80a_sources s ON s.link_id=l.id AND s.owner_id=l.owner_id AND s.ref_id=l.ref_id JOIN public.mp3x_refs r ON r.id=s.ref_id
 WHERE m.community_id=p_id AND m.state='active' AND m.public_offer AND m.material_type='product' AND s.public_offers AND s.host=ANY(p_hosts) AND l.state='active' AND l.title=s.title AND public.mp80a_fingerprint(l.original_url)=s.fingerprint AND l.country=r.country AND l.marketplace=r.marketplace AND public.mp3c_plan(c.owner_id)='essencial' AND EXISTS(SELECT 1 FROM public.mp3c_pilot p WHERE p.user_id=c.owner_id AND p.enabled) AND (p_after IS NULL OR m.id>p_after) ORDER BY m.id,l.id LIMIT 21) z;
 RETURN jsonb_build_object('ok',true,'club',info,'items',rows);
END $$;
REVOKE ALL ON FUNCTION public.mp80def_public(uuid,uuid,text[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp80def_public(uuid,uuid,text[]) TO service_role;
COMMIT;
