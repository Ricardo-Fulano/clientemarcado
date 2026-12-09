-- B96: independent, additive Feed bridge. No change to capture or existing RPCs.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp3f_command(uuid,text,jsonb)') IS NULL OR to_regprocedure('public.mp3f_can_read(uuid,public.mp3f_posts)') IS NULL OR to_regprocedure('public.mp88_group_command(uuid,text,jsonb,boolean)') IS NULL OR NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp94_price_range_valid') THEN RAISE EXCEPTION 'B96: B94 e Feed devem estar instalados'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.mp96_feed_offers (
 post_id uuid PRIMARY KEY REFERENCES public.mp3f_posts(id) ON DELETE CASCADE,
 offer_id uuid NOT NULL REFERENCES public.mp88_group_posts(id) ON DELETE CASCADE,
 affiliate_url text NOT NULL CHECK(length(affiliate_url) BETWEEN 10 AND 2048),
 coupon text CHECK(coupon IS NULL OR coupon ~ '^[A-Za-z0-9_-]{1,40}$'),
 image text CHECK(image IS NULL OR length(image)<=2048),
 price numeric(12,2),price_min numeric(12,2),price_max numeric(12,2),
 captured_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS mp96_feed_offers_offer_idx ON public.mp96_feed_offers(offer_id);
ALTER TABLE public.mp96_feed_offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp96_feed_offers FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp96_feed_publish(p_actor uuid,p_offer uuid,p_expected_url text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb; p public.mp88_group_posts%ROWTYPE; o public.mp88_group_own%ROWTYPE; pid uuid; st text;
BEGIN
 IF p_actor IS NULL OR p_offer IS NULL OR p_expected_url IS NULL OR NOT COALESCE(public.mp3f_eligible(p_actor,NULL),false) OR NOT COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) OR NOT EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno') OR NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 -- Same lock used by the existing Feed publishing pipeline; repeated clicks are idempotent.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0));
 SELECT * INTO p FROM public.mp88_group_posts WHERE id=p_offer AND expires>now() AND market IN ('shopee','mercadolivre','magalu','tiktok') FOR SHARE;
 IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT * INTO o FROM public.mp88_group_own WHERE actor_id=p_actor AND post_id=p_offer AND url=p_expected_url FOR SHARE;
 IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT f.id,f.state INTO pid,st FROM public.mp96_feed_offers m JOIN public.mp3f_posts f ON f.id=m.post_id WHERE m.offer_id=p_offer AND f.author=p_actor AND f.state IN ('active','pending') ORDER BY f.created_at DESC LIMIT 1;
 IF FOUND THEN
  UPDATE public.mp96_feed_offers SET affiliate_url=o.url,coupon=o.coupon,image=p.image,price=p.price,price_min=p.price_min,price_max=p.price_max,captured_at=p.created WHERE post_id=pid;
  RETURN jsonb_build_object('ok',true,'id',pid,'state',st,'existing',true);
 END IF;
 r:=public.mp3f_command(p_actor,'create',jsonb_build_object('community',NULL,'kind','product','title',left(p.title,120),'body','','options','[]'::jsonb,'consent',true,'discoverable',true));
 IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF;
 pid:=(r->>'id')::uuid;
 INSERT INTO public.mp96_feed_offers(post_id,offer_id,affiliate_url,coupon,image,price,price_min,price_max,captured_at) VALUES(pid,p.id,o.url,o.coupon,p.image,p.price,p.price_min,p.price_max,p.created);
 SELECT state INTO STRICT st FROM public.mp3f_posts WHERE id=pid AND author=p_actor;
 RETURN jsonb_build_object('ok',true,'id',pid,'state',st);
END $$;
REVOKE ALL ON FUNCTION public.mp96_feed_publish(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp96_feed_publish(uuid,uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.mp96_feed_read(p_actor uuid,p_ids uuid[]) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(jsonb_agg(jsonb_build_object('id',f.id,'title',f.title,'source',p.source,'market',p.market,'url',m.affiliate_url,'coupon',m.coupon,'image',m.image,'price',m.price,'price_min',m.price_min,'price_max',m.price_max,'captured_at',m.captured_at)), '[]'::jsonb)
 FROM public.mp96_feed_offers m JOIN public.mp3f_posts f ON f.id=m.post_id JOIN public.mp88_group_posts p ON p.id=m.offer_id
 WHERE cardinality(p_ids) BETWEEN 1 AND 20 AND f.id=ANY(p_ids) AND f.community_id IS NULL AND f.state IN ('active','pending') AND public.mp3f_eligible(p_actor,NULL) AND public.mp3f_can_read(p_actor,f) AND public.mp3c_plan(f.author) IN ('loja','essencial') AND EXISTS(SELECT 1 FROM public.mp88_group_own o WHERE o.post_id=m.offer_id AND o.actor_id=f.author AND o.url=m.affiliate_url AND o.coupon IS NOT DISTINCT FROM m.coupon);
$$;
REVOKE ALL ON FUNCTION public.mp96_feed_read(uuid,uuid[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp96_feed_read(uuid,uuid[]) TO service_role;
-- Correct only unclassified clothing already saved; preserve all other categories.
UPDATE public.mp88_group_posts SET category='fashion' WHERE category='other' AND NOT title_pending AND lower(title) ~ '(^|[^[:alnum:]])(meias?|sapatilhas?|roupas? (infantis?|de (menina|menino|bebê)|femininas?|masculinas?)|conjuntos? infantis|conjunto infantil)([^[:alnum:]]|$)';
COMMIT;
SELECT jsonb_build_object('b96',to_regclass('public.mp96_feed_offers') IS NOT NULL,'rls',(SELECT relrowsecurity FROM pg_class WHERE oid='public.mp96_feed_offers'::regclass),'rpc_anon',has_function_privilege('anon','public.mp96_feed_publish(uuid,uuid,text)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp96_feed_publish(uuid,uuid,text)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp96_feed_publish(uuid,uuid,text)','EXECUTE'),'leitura_anon',has_function_privilege('anon','public.mp96_feed_read(uuid,uuid[])','EXECUTE'),'leitura_cliente',has_function_privilege('authenticated','public.mp96_feed_read(uuid,uuid[])','EXECUTE'),'leitura_servidor',has_function_privilege('service_role','public.mp96_feed_read(uuid,uuid[])','EXECUTE')) AS b96_verificacao;
