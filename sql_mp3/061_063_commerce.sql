-- B61-B63: private extension of existing catalogue; no changes to legacy tables/policies.
CREATE TABLE public.mp3x_refs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 marketplace text NOT NULL CHECK(marketplace IN ('shopee','amazon','mercadolivre','aliexpress','tiktok')),
 country text NOT NULL CHECK(country ~ '^[A-Z]{2}$'),
 external_id text NOT NULL CHECK(external_id ~ '^[A-Za-z0-9:]{1,80}$'),
 UNIQUE(marketplace,country,external_id)
);
CREATE TABLE public.mp3x_collections (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_id,id)
);
CREATE UNIQUE INDEX mp3x_collection_name_idx ON public.mp3x_collections(owner_id,lower(title));
CREATE TABLE public.mp3x_campaigns (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 body text NOT NULL DEFAULT '' CHECK(char_length(body)<=2000),
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','active','archived')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(community_id,id)
);
CREATE INDEX mp3x_campaign_community_idx ON public.mp3x_campaigns(community_id,state,created_at DESC);
CREATE TABLE public.mp3x_suggestions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.mp3c_communities(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 ref_id uuid REFERENCES public.mp3x_refs(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 body text NOT NULL DEFAULT '' CHECK(char_length(body)<=2000),
 original_url text NOT NULL CHECK(octet_length(original_url)<=2048 AND original_url ~ '^https://'),
 marketplace text NOT NULL CHECK(marketplace IN ('shopee','amazon','mercadolivre','aliexpress','tiktok','other')),
 country text NOT NULL CHECK(country ~ '^[A-Z]{2}$'),
 allow_original boolean NOT NULL DEFAULT false,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 decided_at timestamptz,
 UNIQUE(community_id,id),
 UNIQUE(community_id,author_id,original_url,country)
);
CREATE INDEX mp3x_suggestions_community_idx ON public.mp3x_suggestions(community_id,state,created_at DESC);
CREATE INDEX mp3x_suggestions_author_idx ON public.mp3x_suggestions(author_id,community_id,created_at DESC);
CREATE TABLE public.mp3x_campaign_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL,
 campaign_id uuid NOT NULL,
 source_suggestion_id uuid,
 link_owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 ref_id uuid REFERENCES public.mp3x_refs(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 original_url text NOT NULL CHECK(octet_length(original_url)<=2048 AND original_url ~ '^https://'),
 marketplace text NOT NULL CHECK(marketplace IN ('shopee','amazon','mercadolivre','aliexpress','tiktok','other')),
 country text NOT NULL CHECK(country ~ '^[A-Z]{2}$'),
 link_mode text NOT NULL CHECK(link_mode IN ('original','own')),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(community_id,campaign_id) REFERENCES public.mp3x_campaigns(community_id,id) ON DELETE CASCADE,
 FOREIGN KEY(community_id,source_suggestion_id) REFERENCES public.mp3x_suggestions(community_id,id) ON DELETE CASCADE,
 CHECK(link_mode<>'original' OR source_suggestion_id IS NOT NULL),
 UNIQUE(campaign_id,original_url,country)
);
CREATE INDEX mp3x_items_campaign_idx ON public.mp3x_campaign_items(campaign_id,created_at);
CREATE TABLE public.mp3x_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 ref_id uuid REFERENCES public.mp3x_refs(id),
 collection_id uuid,
 catalog_item_id uuid REFERENCES public.pagina_catalogo_itens(id) ON DELETE SET NULL,
 campaign_item_id uuid REFERENCES public.mp3x_campaign_items(id) ON DELETE SET NULL,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120),
 body text NOT NULL DEFAULT '' CHECK(char_length(body)<=2000),
 original_url text NOT NULL CHECK(octet_length(original_url)<=2048 AND original_url ~ '^https://'),
 marketplace text NOT NULL CHECK(marketplace IN ('shopee','amazon','mercadolivre','aliexpress','tiktok','other')),
 country text NOT NULL CHECK(country ~ '^[A-Z]{2}$'),
 state text NOT NULL DEFAULT 'active' CHECK(state IN ('active','archived')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(owner_id,collection_id) REFERENCES public.mp3x_collections(owner_id,id),
 UNIQUE(owner_id,original_url,country)
);
CREATE INDEX mp3x_links_owner_idx ON public.mp3x_links(owner_id,state,updated_at DESC);
CREATE INDEX mp3x_links_catalog_idx ON public.mp3x_links(catalog_item_id);
CREATE INDEX mp3x_links_adoption_idx ON public.mp3x_links(campaign_item_id);
CREATE INDEX mp3x_items_suggestion_idx ON public.mp3x_campaign_items(source_suggestion_id);
DO $lockdown$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['mp3x_refs','mp3x_collections','mp3x_campaigns','mp3x_suggestions','mp3x_campaign_items','mp3x_links'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role',t);
 END LOOP;
END $lockdown$;
-- Single RPC; actor exclusively taken from verified bearer by the server route.
CREATE FUNCTION public.mp3x_command(p_actor uuid,p_op text,p_data jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $fn$
DECLARE
 p public.mp3c_pilot%ROWTYPE;
 l public.mp3x_links%ROWTYPE;
 s public.mp3x_suggestions%ROWTYPE;
 c public.mp3x_campaigns%ROWTYPE;
 ci public.mp3x_campaign_items%ROWTYPE;
 v_member public.mp3c_members%ROWTYPE;
 plan text; commercial boolean; manager boolean:=false;
 cid uuid; tid uuid; colid uuid; catid uuid; adopted uuid; refid uuid; linkid uuid; suggestionid uuid;
 market text; nation text; ext text; linkurl text; titletext text; daynow date; n int;
 result jsonb;
 denied constant jsonb:='{"ok":false,"code":"denied"}';
 invalid constant jsonb:='{"ok":false,"code":"invalid"}';
 limited constant jsonb:='{"ok":false,"code":"limit"}';
 duplicated constant jsonb:='{"ok":false,"code":"duplicate"}';
BEGIN
 IF p_actor IS NULL OR p_op IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 IF p_op NOT IN ('availability','library','community','collection','save','archive','restore','suggest','decision','campaign','campaignState','campaignItem') THEN RETURN invalid; END IF;
 IF p_op NOT IN ('availability','library','community') THEN
  -- Same actor lock and profile lock as B58; no parallel writes to quotas/eligibility.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3c-actor:'||p_actor::text,0));
  SELECT * INTO p FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled FOR SHARE;
  IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM 1 FROM public.perfis WHERE user_id=p_actor FOR SHARE;
 ELSE
  SELECT * INTO p FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled;
  IF NOT FOUND THEN
   IF p_op='availability' THEN RETURN '{"ok":true,"available":false,"commercial":false}'::jsonb; END IF;
   RETURN denied;
  END IF;
 END IF;
 plan:=public.mp3c_plan(p_actor);
 commercial:=COALESCE(plan IN ('loja','essencial'),false);
 IF p_op='availability' THEN RETURN jsonb_build_object('ok',true,'available',COALESCE(plan IN ('minipage','agenda','loja','essencial'),false),'commercial',commercial); END IF;
 IF plan IS NULL OR plan NOT IN ('minipage','agenda','loja','essencial') THEN RETURN '{"ok":false,"code":"upgrade"}'::jsonb; END IF;
 IF p_op IN ('library','collection','save','archive','restore') AND NOT commercial THEN RETURN '{"ok":false,"code":"upgrade"}'::jsonb; END IF;
 IF p_op IN ('community','suggest','decision','campaign','campaignState','campaignItem') THEN cid:=(p_data->>'community')::uuid; IF cid IS NULL THEN RETURN invalid; END IF; END IF;
 IF p_op='save' AND p_data->>'campaignItem' IS NOT NULL THEN
  adopted:=(p_data->>'campaignItem')::uuid;
  SELECT community_id INTO cid FROM public.mp3x_campaign_items WHERE id=adopted;
  IF NOT FOUND THEN RETURN denied; END IF;
 END IF;
 IF cid IS NOT NULL THEN
  IF p_op='community' THEN PERFORM 1 FROM public.mp3c_communities WHERE id=cid;
  ELSE PERFORM 1 FROM public.mp3c_communities WHERE id=cid FOR UPDATE; END IF;
  IF NOT FOUND THEN RETURN denied; END IF;
  SELECT * INTO v_member FROM public.mp3c_members WHERE community_id=cid AND user_id=p_actor AND state='active';
  IF NOT FOUND THEN RETURN denied; END IF;
  manager:=v_member.role='owner' AND (plan='essencial' OR p.can_admin) AND EXISTS(SELECT 1 FROM public.mp3c_communities WHERE id=cid AND owner_id=p_actor);
 END IF;
 IF p_op IN ('decision','campaign','campaignState','campaignItem') AND NOT manager THEN RETURN denied; END IF;
 IF p_op='library' THEN
  RETURN jsonb_build_object('ok',true,'collections',COALESCE((SELECT jsonb_agg(x ORDER BY x.title) FROM (SELECT id,title FROM public.mp3x_collections WHERE owner_id=p_actor ORDER BY title LIMIT 20) x),'[]'::jsonb),
  'links',COALESCE((SELECT jsonb_agg(x ORDER BY x.updated_at DESC) FROM (SELECT id,collection_id,catalog_item_id,title,body,original_url,marketplace,country,state,updated_at FROM public.mp3x_links WHERE owner_id=p_actor ORDER BY updated_at DESC LIMIT 200) x),'[]'::jsonb),
  'catalog',COALESCE((SELECT jsonb_agg(x ORDER BY x.titulo) FROM (SELECT id,titulo,destino_url FROM public.pagina_catalogo_itens WHERE user_id=p_actor AND destino_url ~ '^https://' ORDER BY titulo LIMIT 100) x),'[]'::jsonb));
 END IF;
 IF p_op='community' THEN
  result:=jsonb_build_object('ok',true,'manager',manager,'commercial',commercial,
   'suggestions',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT a.id,a.title,a.body,a.original_url,a.marketplace,a.country,a.allow_original,a.state,a.created_at,COALESCE(pr.nome_negocio,'') AS author FROM public.mp3x_suggestions a LEFT JOIN public.perfis pr ON pr.user_id=a.author_id WHERE a.community_id=cid AND (manager OR a.author_id=p_actor) ORDER BY a.created_at DESC LIMIT 100) x),'[]'::jsonb),
   'campaigns',COALESCE((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (SELECT ca.id,ca.title,ca.body,ca.state,ca.created_at,COALESCE((SELECT jsonb_agg(y ORDER BY y.created_at) FROM (SELECT i.id,i.title,i.original_url,i.marketplace,i.country,i.link_mode,i.created_at,(i.source_suggestion_id IS NOT NULL) AS suggested FROM public.mp3x_campaign_items i WHERE i.campaign_id=ca.id AND i.community_id=cid ORDER BY i.created_at LIMIT 30) y),'[]'::jsonb) AS items FROM public.mp3x_campaigns ca WHERE ca.community_id=cid AND (manager OR ca.state='active') ORDER BY ca.created_at DESC LIMIT 30) x),'[]'::jsonb),
   'ownLinks',CASE WHEN manager AND commercial THEN COALESCE((SELECT jsonb_agg(x ORDER BY x.title) FROM (SELECT id,title FROM public.mp3x_links WHERE owner_id=p_actor AND state='active' ORDER BY title LIMIT 100) x),'[]'::jsonb) ELSE '[]'::jsonb END);
  RETURN result;
 END IF;
 -- Shared existing write budget (no new cron/queue); all changes scoped and serialized.
 daynow:=(now() AT TIME ZONE 'UTC')::date;
 DELETE FROM public.mp3c_quota WHERE actor_id=p_actor AND day<daynow-30;
 INSERT INTO public.mp3c_quota(actor_id,day,kind,amount) VALUES(p_actor,daynow,'write',1)
 ON CONFLICT(actor_id,day,kind) DO UPDATE SET amount=mp3c_quota.amount+1 WHERE mp3c_quota.amount<60 RETURNING amount INTO n;
 IF NOT FOUND THEN RETURN limited; END IF;
 tid:=(p_data->>'id')::uuid;
 IF p_op='collection' THEN
  IF (SELECT count(*) FROM public.mp3x_collections WHERE owner_id=p_actor)>=20 THEN RETURN limited; END IF;
  INSERT INTO public.mp3x_collections(owner_id,title) VALUES(p_actor,p_data->>'title') RETURNING id INTO tid;
 ELSIF p_op IN ('archive','restore') THEN
  IF tid IS NULL THEN RETURN invalid; END IF;
  IF p_op='restore' AND (SELECT count(*) FROM public.mp3x_links WHERE owner_id=p_actor AND state='active' AND id<>tid)>=100 THEN RETURN limited; END IF;
  UPDATE public.mp3x_links SET state=CASE WHEN p_op='archive' THEN 'archived' ELSE 'active' END,updated_at=now() WHERE owner_id=p_actor AND id=tid;
  IF NOT FOUND THEN RETURN denied; END IF;
 ELSIF p_op IN ('save','suggest') THEN
  market:=p_data->>'market'; nation:=p_data->>'country'; ext:=p_data->>'externalId'; linkurl:=p_data->>'url'; titletext:=p_data->>'title';
  IF market IS NULL OR market NOT IN ('shopee','amazon','mercadolivre','aliexpress','tiktok','other') OR nation IS NULL OR nation !~ '^[A-Z]{2}$' OR linkurl IS NULL OR linkurl !~ '^https://' OR char_length(linkurl)>2048 OR titletext IS NULL THEN RETURN invalid; END IF;
  IF ext IS NOT NULL AND (market='other' OR ext !~ '^[A-Za-z0-9:]{1,80}$') THEN RETURN invalid; END IF;
  IF p_op='save' THEN
   colid:=(p_data->>'collection')::uuid; catid:=(p_data->>'catalog')::uuid;
   IF colid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp3x_collections WHERE owner_id=p_actor AND id=colid) THEN RETURN denied; END IF;
   IF catid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.pagina_catalogo_itens WHERE user_id=p_actor AND id=catid AND destino_url=linkurl) THEN RETURN denied; END IF;
   IF tid IS NULL THEN
    IF (SELECT count(*) FROM public.mp3x_links WHERE owner_id=p_actor)>=200 OR (SELECT count(*) FROM public.mp3x_links WHERE owner_id=p_actor AND state='active')>=100 THEN RETURN limited; END IF;
   ELSE SELECT * INTO l FROM public.mp3x_links WHERE owner_id=p_actor AND id=tid; IF NOT FOUND THEN RETURN denied; END IF;
   END IF;
   IF adopted IS NOT NULL THEN
    SELECT i.* INTO ci FROM public.mp3x_campaign_items i JOIN public.mp3x_campaigns ca ON ca.id=i.campaign_id AND ca.community_id=i.community_id WHERE i.id=adopted AND i.community_id=cid AND ca.state='active';
    IF NOT FOUND OR ci.country<>nation OR ci.marketplace<>market OR linkurl=ci.original_url THEN RETURN denied; END IF;
    IF ci.ref_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.mp3x_refs r WHERE r.id=ci.ref_id AND r.marketplace=market AND r.country=nation AND r.external_id=ext) THEN RETURN invalid; END IF;
   END IF;
  ELSE
   IF (SELECT count(*) FROM public.mp3x_suggestions WHERE community_id=cid)>=100 OR (SELECT count(*) FROM public.mp3x_suggestions WHERE community_id=cid AND author_id=p_actor)>=20 THEN RETURN limited; END IF;
  END IF;
  IF ext IS NOT NULL THEN
   INSERT INTO public.mp3x_refs(marketplace,country,external_id) VALUES(market,nation,ext) ON CONFLICT(marketplace,country,external_id) DO NOTHING;
   SELECT id INTO refid FROM public.mp3x_refs WHERE marketplace=market AND country=nation AND external_id=ext;
  END IF;
  IF p_op='save' THEN
   IF tid IS NULL THEN
    INSERT INTO public.mp3x_links(owner_id,ref_id,collection_id,catalog_item_id,campaign_item_id,title,body,original_url,marketplace,country) VALUES(p_actor,refid,colid,catid,adopted,titletext,COALESCE(p_data->>'body',''),linkurl,market,nation) RETURNING id INTO tid;
   ELSE
    UPDATE public.mp3x_links SET ref_id=refid,collection_id=colid,catalog_item_id=catid,campaign_item_id=CASE WHEN adopted IS NOT NULL THEN adopted WHEN original_url=linkurl AND country=nation THEN campaign_item_id ELSE NULL END,title=titletext,body=COALESCE(p_data->>'body',''),original_url=linkurl,marketplace=market,country=nation,updated_at=now() WHERE id=tid AND owner_id=p_actor;
   END IF;
  ELSE
   INSERT INTO public.mp3x_suggestions(community_id,author_id,ref_id,title,body,original_url,marketplace,country,allow_original) VALUES(cid,p_actor,refid,titletext,COALESCE(p_data->>'body',''),linkurl,market,nation,COALESCE((p_data->>'allowOriginal')::boolean,false)) RETURNING id INTO tid;
   PERFORM public.mp3c_notify((SELECT owner_id FROM public.mp3c_communities WHERE id=cid),'mp3c_request');
  END IF;
 ELSIF p_op='decision' THEN
  UPDATE public.mp3x_suggestions SET state=p_data->>'decision',decided_at=now() WHERE id=tid AND community_id=cid AND state='pending' AND p_data->>'decision' IN ('approved','rejected') RETURNING * INTO s;
  IF NOT FOUND THEN RETURN denied; END IF;
  PERFORM public.mp3c_notify(s.author_id,'mp3c_decision');
 ELSIF p_op='campaign' THEN
  IF (SELECT count(*) FROM public.mp3x_campaigns WHERE community_id=cid)>=30 THEN RETURN limited; END IF;
  INSERT INTO public.mp3x_campaigns(community_id,author_id,title,body) VALUES(cid,p_actor,p_data->>'title',COALESCE(p_data->>'body','')) RETURNING id INTO tid;
 ELSIF p_op='campaignState' THEN
  SELECT * INTO c FROM public.mp3x_campaigns WHERE id=tid AND community_id=cid;
  IF NOT FOUND THEN RETURN denied; END IF;
  IF NOT ((c.state='draft' AND p_data->>'state'='active') OR (c.state IN ('draft','active') AND p_data->>'state'='archived')) THEN RETURN invalid; END IF;
  UPDATE public.mp3x_campaigns SET state=p_data->>'state' WHERE id=tid AND community_id=cid;
  IF p_data->>'state'='active' THEN
   FOR linkid IN SELECT user_id FROM public.mp3c_members WHERE community_id=cid AND state='active' AND user_id<>p_actor LIMIT 100 LOOP PERFORM public.mp3c_notify(linkid,'mp3c_material'); END LOOP;
  END IF;
 ELSIF p_op='campaignItem' THEN
  SELECT * INTO c FROM public.mp3x_campaigns WHERE id=tid AND community_id=cid AND state='draft';
  IF NOT FOUND THEN RETURN denied; END IF;
  IF (SELECT count(*) FROM public.mp3x_campaign_items WHERE campaign_id=c.id)>=30 THEN RETURN limited; END IF;
  suggestionid:=(p_data->>'suggestion')::uuid; linkid:=(p_data->>'link')::uuid;
  IF suggestionid IS NOT NULL THEN SELECT * INTO s FROM public.mp3x_suggestions WHERE id=suggestionid AND community_id=cid AND state='approved'; IF NOT FOUND THEN RETURN denied; END IF; END IF;
  IF p_data->>'mode'='original' THEN
   IF suggestionid IS NULL OR NOT s.allow_original OR linkid IS NOT NULL THEN RETURN denied; END IF;
   INSERT INTO public.mp3x_campaign_items(community_id,campaign_id,source_suggestion_id,link_owner_id,ref_id,title,original_url,marketplace,country,link_mode) VALUES(cid,c.id,s.id,s.author_id,s.ref_id,s.title,s.original_url,s.marketplace,s.country,'original') RETURNING id INTO tid;
  ELSIF p_data->>'mode'='own' THEN
   IF NOT commercial OR linkid IS NULL THEN RETURN denied; END IF;
   SELECT * INTO l FROM public.mp3x_links WHERE id=linkid AND owner_id=p_actor AND state='active'; IF NOT FOUND THEN RETURN denied; END IF;
   -- For conversion to own link, require verified equality of recognized identifiers. Unknown short links remain original or manual unrelated items.
   IF suggestionid IS NOT NULL AND (s.ref_id IS NULL OR l.ref_id IS DISTINCT FROM s.ref_id) THEN RETURN invalid; END IF;
   INSERT INTO public.mp3x_campaign_items(community_id,campaign_id,source_suggestion_id,link_owner_id,ref_id,title,original_url,marketplace,country,link_mode) VALUES(cid,c.id,suggestionid,p_actor,l.ref_id,l.title,l.original_url,l.marketplace,l.country,'own') RETURNING id INTO tid;
  ELSE RETURN invalid; END IF;
 ELSE RETURN invalid; END IF;
 IF cid IS NOT NULL THEN INSERT INTO public.mp3c_audit(community_id,actor_id,action,target_id) VALUES(cid,p_actor,'commerce:'||p_op,tid); END IF;
 RETURN jsonb_build_object('ok',true,'id',tid);
EXCEPTION WHEN unique_violation THEN RETURN duplicated;
 WHEN invalid_text_representation OR check_violation OR not_null_violation OR foreign_key_violation THEN RETURN invalid;
END $fn$;
REVOKE ALL ON FUNCTION public.mp3x_command(uuid,text,jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mp3x_command(uuid,text,jsonb) TO service_role;
