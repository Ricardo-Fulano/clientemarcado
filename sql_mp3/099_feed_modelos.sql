-- B99. Activate only the explicitly requested pilot profile. No billing/plan/admin changes.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $$ BEGIN
 IF to_regprocedure('public.mp98_feed_publish(uuid,uuid,text,uuid)') IS NULL OR to_regprocedure('public.mp96_feed_read(uuid,uuid[])') IS NULL OR to_regprocedure('public.mp3s_b79f_slug_page(uuid,text,timestamp with time zone,uuid,boolean)') IS NULL THEN RAISE EXCEPTION 'B99 exige B96, B98 e RPC social da slug B79F instalados'; END IF;
 IF COALESCE((SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp96_feed_publish(uuid,uuid,text)')),'') NOT IN ('aed55e9285582288f6603885dc11cd6e','05f8227b3efaddd4adaf6d74e62b09a3') THEN RAISE EXCEPTION 'B99: RPC mp96_feed_publish divergente; nenhuma alteração aplicada'; END IF;
 IF COALESCE((SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp98_feed_publish(uuid,uuid,text,uuid)')),'') NOT IN ('18e78abb5505381edc174dfab9099411','c72872a0f4cf00b08dc72a3333bdce94') THEN RAISE EXCEPTION 'B99: RPC mp98_feed_publish divergente; nenhuma alteração aplicada'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.mp99_feed_pilot_accounts (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 enabled boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mp99_feed_pilot_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mp99_feed_pilot_accounts FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp99_feed_access(p_actor uuid) RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_actor IS NULL OR NOT COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) THEN RETURN 'feed_plan'; END IF;
 IF EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND suspended) THEN RETURN 'feed_suspended'; END IF;
 IF NOT COALESCE(public.mp3f_eligible(p_actor,NULL),false) THEN RETURN 'feed_pilot'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.perfis WHERE user_id=p_actor AND modalidade_acesso='interno') AND NOT EXISTS(SELECT 1 FROM public.mp99_feed_pilot_accounts WHERE user_id=p_actor AND enabled) THEN RETURN 'feed_pilot_scope'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN 'feed_profile'; END IF;
 RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.mp99_feed_access(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp99_feed_access(uuid) TO service_role;
DO $$ DECLARE uid uuid; n int; plan text; BEGIN
 SELECT count(*) INTO n FROM auth.users u WHERE lower(u.email)=lower('misteriosoviaje@gmail.com') AND EXISTS(SELECT 1 FROM public.perfis_publicos v WHERE v.user_id=u.id AND v.slug='modelos');
 IF n<>1 THEN RAISE EXCEPTION 'B99: email e slug modelos não correspondem a exatamente uma conta. Nada aplicado.'; END IF;
 SELECT u.id INTO uid FROM auth.users u WHERE lower(u.email)=lower('misteriosoviaje@gmail.com') AND EXISTS(SELECT 1 FROM public.perfis_publicos v WHERE v.user_id=u.id AND v.slug='modelos');
 plan:=public.mp3c_plan(uid);
 IF plan IS NULL OR plan NOT IN ('loja','essencial') THEN RAISE EXCEPTION 'B99: modelos sem plano Loja/Pro elegível. Plano efetivo: %. Nenhuma alteração de assinatura realizada.',coalesce(plan,'sem acesso'); END IF;
 IF EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=uid AND suspended) THEN RAISE EXCEPTION 'B99: perfil social suspenso; não será desbloqueado automaticamente'; END IF;
 INSERT INTO public.mp3c_pilot(user_id,enabled,can_admin,notify) VALUES(uid,true,false,false) ON CONFLICT(user_id) DO UPDATE SET enabled=true;
 INSERT INTO public.mp3e_profiles(user_id,visible) VALUES(uid,true) ON CONFLICT(user_id) DO UPDATE SET visible=true,updated_at=now() WHERE NOT public.mp3e_profiles.suspended;
 INSERT INTO public.mp99_feed_pilot_accounts(user_id,enabled) VALUES(uid,true) ON CONFLICT(user_id) DO UPDATE SET enabled=true;
 IF public.mp99_feed_access(uid) IS DISTINCT FROM 'ok' THEN RAISE EXCEPTION 'B99: ativação não validada'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.mp96_feed_publish(p_actor uuid,p_offer uuid,p_expected_url text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb; p public.mp88_group_posts%ROWTYPE; o public.mp88_group_own%ROWTYPE; pid uuid; st text;
BEGIN
 IF p_actor IS NULL OR p_offer IS NULL OR p_expected_url IS NULL OR public.mp99_feed_access(p_actor) IS DISTINCT FROM 'ok' THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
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
 IF p_actor IS NULL OR p_offer IS NULL OR p_expected_url IS NULL OR p_request IS NULL OR public.mp99_feed_access(p_actor) IS DISTINCT FROM 'ok' THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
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
SELECT jsonb_build_object('b99',true,'slug',v.slug,'plano',public.mp3c_plan(u.id),'piloto_ativo',EXISTS(SELECT 1 FROM public.mp3c_pilot p WHERE p.user_id=u.id AND enabled),'perfil_social_visivel',EXISTS(SELECT 1 FROM public.mp3e_profiles p WHERE p.user_id=u.id AND visible AND NOT suspended),'feed_elegivel',public.mp3f_eligible(u.id,NULL),'publicacao_oferta',public.mp99_feed_access(u.id),'rpc_anon',has_function_privilege('anon','public.mp99_feed_access(uuid)','EXECUTE'),'rpc_cliente',has_function_privilege('authenticated','public.mp99_feed_access(uuid)','EXECUTE'),'rpc_servidor',has_function_privilege('service_role','public.mp99_feed_access(uuid)','EXECUTE')) AS b99_verificacao FROM auth.users u JOIN public.perfis_publicos v ON v.user_id=u.id WHERE lower(u.email)=lower('misteriosoviaje@gmail.com') AND v.slug='modelos';
