-- B98: retirada de oferta do banco compartilhado, com preservação dos destinos já publicados.
-- Aplicar somente após B94 e B96; não executa DELETE nem altera políticas de mídia.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regclass('public.mp96_feed_offers') IS NULL OR to_regprocedure('public.mp96_feed_publish(uuid,uuid,text)') IS NULL OR to_regprocedure('public.mp88_group_command(uuid,text,jsonb,boolean)') IS NULL OR NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp94_price_range_valid') THEN RAISE EXCEPTION 'B98 exige SQL B94 e B96 instalados'; END IF;
 IF position('preview_version'',94' in pg_get_functiondef('public.mp88_group_command(uuid,text,jsonb,boolean)'::regprocedure))=0 THEN RAISE EXCEPTION 'B98: versão inesperada da RPC de ofertas'; END IF;
END $$;
ALTER TABLE public.mp88_group_posts ADD COLUMN IF NOT EXISTS withdrawn_at timestamptz;
ALTER TABLE public.mp96_feed_offers ADD COLUMN IF NOT EXISTS request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS mp98_feed_request_uidx ON public.mp96_feed_offers(request_id) WHERE request_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.mp88_group_command(p_actor uuid,p_op text,p_data jsonb,p_admin boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; minute_now bigint; rid uuid; r jsonb; term text; cat text; offst integer; m text; u text;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF NOT COALESCE(p_admin,false) AND NOT (COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled)) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 minute_now:=floor(extract(epoch FROM clock_timestamp())/60)::bigint;
 INSERT INTO public.mp80a_limits(actor_id,minute,amount) VALUES(p_actor,minute_now,1) ON CONFLICT(actor_id) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp80a_limits.minute=EXCLUDED.minute THEN mp80a_limits.amount+1 ELSE 1 END WHERE mp80a_limits.minute<>EXCLUDED.minute OR mp80a_limits.amount<30 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 IF p_op='reference' THEN
  m:=p_data->>'market'; u:=p_data->>'value'; IF m IS NULL OR m NOT IN ('shopee','mercadolivre','magalu','tiktok') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF u IS NULL THEN DELETE FROM public.mp90_shop_refs WHERE actor_id=p_actor AND market=m; ELSE INSERT INTO public.mp90_shop_refs(actor_id,market,reference) VALUES(p_actor,m,u) ON CONFLICT(actor_id,market) DO UPDATE SET reference=EXCLUDED.reference; END IF;
  RETURN jsonb_build_object('ok',true,'references',coalesce((SELECT jsonb_object_agg(market,reference) FROM public.mp90_shop_refs WHERE actor_id=p_actor),'{}'::jsonb));
 ELSIF p_op='handoff' THEN
  SELECT jsonb_build_object('id',p.id,'source',p.source,'title',p.title,'price',p.price,'image',p.image,'url',o.url,'coupon',o.coupon) INTO r FROM public.mp88_group_posts p JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=(p_data->>'id')::uuid AND p.withdrawn_at IS NULL AND p.expires>now() AND p.market IN ('shopee','mercadolivre','magalu','tiktok');
  IF r IS NULL THEN RETURN '{"ok":false,"code":"denied"}'; END IF; RETURN jsonb_build_object('ok',true,'handoff',r);
 ELSIF p_op='list' THEN
  term:=coalesce(p_data->>'q',''); cat:=p_data->>'category'; offst:=(p_data->>'offset')::int; m:=coalesce(p_data->>'market','all');
  IF m NOT IN ('all','shopee','mercadolivre','magalu','tiktok') OR length(term)>80 OR cat IS NULL OR cat NOT IN ('all','home','fashion','beauty','tech','baby','sports','pets','auto','other') OR offst IS NULL OR offst NOT BETWEEN 0 AND 5000 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created DESC,x.id),'[]'::jsonb) INTO r FROM (SELECT p.id,p.title,p.source,p.market,p.category,p.price,p.price_min,p.price_max,p.previous,p.created,p.expires,p.title_pending,p.image,o.url AS "ownUrl",o.coupon,(p.publisher_id=p_actor OR coalesce(p_admin,false)) AS "canRemove" FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.market IN ('shopee','mercadolivre','magalu','tiktok') AND (m='all' OR p.market=m) AND p.withdrawn_at IS NULL AND p.expires>now()-interval '7 days' AND (cat='all' OR p.category=cat) AND (term='' OR to_tsvector('simple'::regconfig,p.title) @@ plainto_tsquery('simple'::regconfig,term)) ORDER BY p.created DESC,p.id LIMIT 21 OFFSET offst)x;
  RETURN jsonb_build_object('ok',true,'items',r,'admin',coalesce(p_admin,false),'version',90,'preview_version',94,'references',coalesce((SELECT jsonb_object_agg(market,reference) FROM public.mp90_shop_refs WHERE actor_id=p_actor),'{}'::jsonb));
 ELSIF p_op IN ('post','publish','publish94') THEN
  IF p_op='post' AND NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  PERFORM pg_advisory_xact_lock(88001);
  IF p_data->>'market' NOT IN ('shopee','mercadolivre','magalu','tiktok') THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_op IN ('publish','publish94') AND (p_data->>'url' IS NULL OR p_data->'confirmed' IS DISTINCT FROM 'true'::jsonb OR (p_data->>'url'=p_data->>'source' AND (p_data->'alreadyOwn' IS DISTINCT FROM 'true'::jsonb OR EXISTS(SELECT 1 FROM public.mp88_group_posts x WHERE x.source=p_data->>'source' AND x.publisher_id IS DISTINCT FROM p_actor AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own o WHERE o.post_id=x.id AND o.actor_id=p_actor AND o.url=x.source))))) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_op IN ('publish','publish94') THEN PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text,88)); END IF;
  IF p_op IN ('publish','publish94') AND (SELECT count(*) FROM public.mp88_group_own WHERE actor_id=p_actor)>=500 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own o JOIN public.mp88_group_posts p ON p.id=o.post_id WHERE o.actor_id=p_actor AND p.source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  IF (SELECT count(*) FROM public.mp88_group_posts)>=5000 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_posts WHERE source=p_data->>'source') THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp88_group_posts AS p(source,market,title,category,price,price_min,price_max,previous,image,title_pending,publisher_id) VALUES(p_data->>'source',p_data->>'market',p_data->>'title',p_data->>'category',(p_data->>'price')::numeric,(p_data->>'price_min')::numeric,(p_data->>'price_max')::numeric,(p_data->>'previous')::numeric,p_data->>'image',coalesce((p_data->>'title_pending')::boolean,false),p_actor)
  ON CONFLICT(source) DO UPDATE SET title=CASE WHEN EXCLUDED.title_pending AND NOT p.title_pending THEN p.title ELSE EXCLUDED.title END,category=CASE WHEN EXCLUDED.title_pending AND NOT p.title_pending THEN p.category ELSE EXCLUDED.category END,title_pending=p.title_pending AND EXCLUDED.title_pending,price=EXCLUDED.price,price_min=EXCLUDED.price_min,price_max=EXCLUDED.price_max,previous=EXCLUDED.previous,image=coalesce(EXCLUDED.image,p.image),created=now(),expires=now()+interval '24 hours',withdrawn_at=NULL WHERE p.publisher_id=p_actor OR coalesce(p_admin,false) RETURNING id INTO rid;
  IF rid IS NULL THEN SELECT id INTO rid FROM public.mp88_group_posts WHERE source=p_data->>'source' AND withdrawn_at IS NULL AND expires>now(); END IF;
  IF rid IS NULL THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_op IN ('publish','publish94') THEN INSERT INTO public.mp88_group_own(actor_id,post_id,url,coupon) VALUES(p_actor,rid,p_data->>'url',p_data->>'coupon') ON CONFLICT(actor_id,post_id) DO UPDATE SET url=EXCLUDED.url,coupon=EXCLUDED.coupon,updated=now(); END IF;
  SELECT (to_jsonb(p)-'publisher_id'-'withdrawn_at')||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon,'canRemove',(p.publisher_id=p_actor OR coalesce(p_admin,false))) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r,'version',90,'preview_version',94);
 ELSIF p_op IN ('enrich','enrich94') THEN
  rid:=(p_data->>'id')::uuid;
  UPDATE public.mp88_group_posts AS p SET
   title=CASE WHEN p.title_pending AND p_data->>'title' IS NOT NULL THEN p_data->>'title' ELSE p.title END,
   category=CASE WHEN p.title_pending AND p_data->>'title' IS NOT NULL THEN p_data->>'category' ELSE p.category END,
   title_pending=CASE WHEN p_data->>'title' IS NOT NULL THEN false ELSE p.title_pending END,
   price=CASE WHEN p.price_min IS NOT NULL THEN p.price ELSE coalesce(p.price,(p_data->>'price')::numeric) END,
   price_min=CASE WHEN p.price IS NULL AND p.price_min IS NULL AND p_data->>'price' IS NULL THEN (p_data->>'price_min')::numeric ELSE p.price_min END,
   price_max=CASE WHEN p.price IS NULL AND p.price_max IS NULL AND p_data->>'price' IS NULL THEN (p_data->>'price_max')::numeric ELSE p.price_max END,
   image=coalesce(p_data->>'image',p.image)
  WHERE p.id=rid AND p.withdrawn_at IS NULL AND (p.publisher_id=p_actor OR coalesce(p_admin,false)) AND p.source=p_data->>'source' AND p.created=(p_data->>'created')::timestamptz AND p.expires>now();
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  SELECT (to_jsonb(p)-'publisher_id'-'withdrawn_at')||jsonb_build_object('ownUrl',o.url,'coupon',o.coupon,'canRemove',(p.publisher_id=p_actor OR coalesce(p_admin,false))) INTO r FROM public.mp88_group_posts p LEFT JOIN public.mp88_group_own o ON o.post_id=p.id AND o.actor_id=p_actor WHERE p.id=rid;
  RETURN jsonb_build_object('ok',true,'post',r,'version',90,'preview_version',94);
 ELSIF p_op='remove' THEN
  -- Withdraw only the shared listing. Preserve all personal links and existing Feed/Catalog posts.
  PERFORM pg_advisory_xact_lock(88001);
  UPDATE public.mp88_group_posts SET withdrawn_at=coalesce(withdrawn_at,now()) WHERE id=(p_data->>'id')::uuid AND (publisher_id=p_actor OR coalesce(p_admin,false));
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  RETURN '{"ok":true}';
 ELSIF p_op='own' THEN
  rid:=(p_data->>'id')::uuid;
  SELECT market,source INTO m,u FROM public.mp88_group_posts WHERE id=rid AND withdrawn_at IS NULL AND expires>now() AND market IN ('shopee','mercadolivre','magalu','tiktok');
  IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  IF p_data->>'source' IS DISTINCT FROM u OR p_data->>'market' IS DISTINCT FROM m OR p_data->'confirmed' IS DISTINCT FROM 'true'::jsonb THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  IF p_data->>'url'=u AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own WHERE actor_id=p_actor AND post_id=rid AND url=u) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text,88));
  IF (SELECT count(*) FROM public.mp88_group_own WHERE actor_id=p_actor)>=500 AND NOT EXISTS(SELECT 1 FROM public.mp88_group_own WHERE actor_id=p_actor AND post_id=rid) THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp88_group_own(actor_id,post_id,url,coupon) VALUES(p_actor,rid,p_data->>'url',p_data->>'coupon') ON CONFLICT(actor_id,post_id) DO UPDATE SET url=EXCLUDED.url,coupon=EXCLUDED.coupon,updated=now();
  RETURN '{"ok":true}';
 END IF;
 RETURN '{"ok":false,"code":"invalid"}';
EXCEPTION WHEN data_exception OR check_violation OR not_null_violation THEN RETURN '{"ok":false,"code":"invalid"}';
END $$;
REVOKE ALL ON FUNCTION public.mp88_group_command(uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp88_group_command(uuid,text,jsonb,boolean) TO service_role;
CREATE OR REPLACE FUNCTION public.mp96_feed_publish(p_actor uuid,p_offer uuid,p_expected_url text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb; p public.mp88_group_posts%ROWTYPE; o public.mp88_group_own%ROWTYPE; pid uuid; st text;
BEGIN
 IF p_actor IS NULL OR p_offer IS NULL OR p_expected_url IS NULL OR NOT COALESCE(public.mp3f_eligible(p_actor,NULL),false) OR NOT COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) OR NOT EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno') OR NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 -- Same lock used by the existing Feed publishing pipeline; repeated clicks are idempotent.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0));
 SELECT * INTO p FROM public.mp88_group_posts WHERE id=p_offer AND withdrawn_at IS NULL AND expires>now() AND market IN ('shopee','mercadolivre','magalu','tiktok') FOR SHARE;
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
CREATE OR REPLACE FUNCTION public.mp98_feed_publish(p_actor uuid,p_offer uuid,p_expected_url text,p_request uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb; p public.mp88_group_posts%ROWTYPE; o public.mp88_group_own%ROWTYPE; pid uuid; st text; prior_actor uuid; prior_offer uuid;
BEGIN
 IF p_actor IS NULL OR p_offer IS NULL OR p_expected_url IS NULL OR p_request IS NULL OR NOT COALESCE(public.mp3f_eligible(p_actor,NULL),false) OR NOT COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) OR NOT EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno') OR NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 -- Existing Feed lock; a new explicit confirmation creates a new post; retry of the same request is idempotent.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mp3e-mutation',0));
 SELECT * INTO p FROM public.mp88_group_posts WHERE id=p_offer AND withdrawn_at IS NULL AND expires>now() AND market IN ('shopee','mercadolivre','magalu','tiktok') FOR SHARE;
 IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT * INTO o FROM public.mp88_group_own WHERE actor_id=p_actor AND post_id=p_offer AND url=p_expected_url FOR SHARE;
 IF NOT FOUND THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 SELECT f.id,f.state,f.author,m.offer_id INTO pid,st,prior_actor,prior_offer FROM public.mp96_feed_offers m JOIN public.mp3f_posts f ON f.id=m.post_id WHERE m.request_id=p_request;
 IF FOUND THEN
  IF prior_actor IS DISTINCT FROM p_actor OR prior_offer IS DISTINCT FROM p_offer OR st NOT IN ('active','pending') THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  RETURN jsonb_build_object('ok',true,'id',pid,'state',st,'existing',true);
 END IF;
 r:=public.mp3f_command(p_actor,'create',jsonb_build_object('community',NULL,'kind','product','title',left(p.title,120),'body','','options','[]'::jsonb,'consent',true,'discoverable',true));
 IF r->'ok' IS DISTINCT FROM 'true'::jsonb THEN RETURN r; END IF;
 pid:=(r->>'id')::uuid;
 INSERT INTO public.mp96_feed_offers(post_id,offer_id,affiliate_url,coupon,image,price,price_min,price_max,captured_at,request_id) VALUES(pid,p.id,o.url,o.coupon,p.image,p.price,p.price_min,p.price_max,p.created,p_request);
 SELECT state INTO STRICT st FROM public.mp3f_posts WHERE id=pid AND author=p_actor;
 RETURN jsonb_build_object('ok',true,'id',pid,'state',st);
END $$;
REVOKE ALL ON FUNCTION public.mp98_feed_publish(uuid,uuid,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp98_feed_publish(uuid,uuid,text,uuid) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
SELECT jsonb_build_object('b98',to_regprocedure('public.mp98_feed_publish(uuid,uuid,text,uuid)') IS NOT NULL,'retirada',EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='mp88_group_posts' AND column_name='withdrawn_at'),'rpc_anon',has_function_privilege('anon','public.mp98_feed_publish(uuid,uuid,text,uuid)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp98_feed_publish(uuid,uuid,text,uuid)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp98_feed_publish(uuid,uuid,text,uuid)','EXECUTE')) AS b98_verificacao;
