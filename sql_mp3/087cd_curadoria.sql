BEGIN;
SET LOCAL lock_timeout='5s';
ALTER TABLE public.mp87b_curated ADD COLUMN IF NOT EXISTS extra numeric(5,2) CHECK(extra>0 AND extra<=100), ADD COLUMN IF NOT EXISTS redeem text CHECK(char_length(redeem)<=1024);
ALTER TABLE public.mp87b_coupons ADD COLUMN IF NOT EXISTS redeem text CHECK(char_length(redeem)<=1024);
ALTER TABLE public.mp87b_coupons ALTER COLUMN code DROP NOT NULL;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='mp87cd_coupon_value' AND conrelid='public.mp87b_coupons'::regclass) THEN ALTER TABLE public.mp87b_coupons ADD CONSTRAINT mp87cd_coupon_value CHECK(code IS NOT NULL OR redeem IS NOT NULL); END IF; END $$;
CREATE OR REPLACE FUNCTION public.mp87cd_category(title text) RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
 SELECT CASE
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(bebe|baby|maternidade|fralda|mamadeira|chupeta|berco)([^a-z0-9]|$)' THEN 'baby'
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(pet|cachorro|gato|racao|coleira|aquario)([^a-z0-9]|$)' THEN 'pets'
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(maquiagem|batom|perfume|shampoo|creme|beleza|esmalte|secador)([^a-z0-9]|$)' THEN 'beauty'
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(iphone|celular|smartphone|notebook|tablet|fone|bluetooth|teclado|mouse|monitor|carregador|computador)([^a-z0-9]|$)' THEN 'tech'
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(esporte|academia|whey|halter|bicicleta|fitness|creatina)([^a-z0-9]|$)' THEN 'sports'
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(vestido|camiseta|calca|blusa|tenis|sapato|bolsa|bone|roupa|moda)([^a-z0-9]|$)' THEN 'fashion'
 WHEN translate(lower(title),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z0-9])(casa|cozinha|organizador|air fryer|geladeira|liquidificador|panela|luminaria|aspirador|decoracao|toalha|cama|mesa)([^a-z0-9]|$)' THEN 'home'
 ELSE 'other' END
$$;
REVOKE ALL ON FUNCTION public.mp87cd_category(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp87cd_redeem_ok(u text,m text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT u IS NULL OR (char_length(u)<=1024 AND u !~ '[[:space:][:cntrl:]<>"#]' AND position(chr(92) in u)=0 AND position(chr(39) in u)=0 AND u !~* '[?&](url|redirect|redirect_uri|next|return|return_url|target|dest|destination|continue)=' AND CASE m WHEN 'shopee' THEN u ~ '^https://(www\.)?shopee\.com\.br/[^/?#]' WHEN 'mercadolivre' THEN u ~ '^https://(www\.|produto\.)?mercadolivre\.com\.br/[^/?#]' WHEN 'amazon' THEN u ~ '^https://(www\.)?amazon\.com\.br/[^/?#]' ELSE false END)
$$;
REVOKE ALL ON FUNCTION public.mp87cd_redeem_ok(text,text) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp87b_command(p_actor uuid,p_op text,p_data jsonb,p_hosts text[],p_admin boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb; rid uuid; market text; n integer; moment bigint; result jsonb; term text; cat text; mode text; offst integer;
BEGIN
 IF p_actor IS NULL OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 IF NOT COALESCE(p_admin,false) AND NOT (COALESCE(public.mp3c_plan(p_actor) IN ('loja','essencial'),false) AND EXISTS(SELECT 1 FROM public.mp3c_pilot WHERE user_id=p_actor AND enabled)) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 moment:=floor(extract(epoch FROM clock_timestamp())/60)::bigint;
 INSERT INTO public.mp80a_limits(actor_id,minute,amount) VALUES(p_actor,moment,1) ON CONFLICT(actor_id) DO UPDATE SET minute=EXCLUDED.minute,amount=CASE WHEN mp80a_limits.minute=EXCLUDED.minute THEN mp80a_limits.amount+1 ELSE 1 END WHERE mp80a_limits.minute<>EXCLUDED.minute OR mp80a_limits.amount<30 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 IF p_op='curate' THEN
  IF NOT COALESCE(p_admin,false) OR jsonb_typeof(p_data->'items') IS DISTINCT FROM 'array' THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  IF jsonb_array_length(p_data->'items') NOT BETWEEN 1 AND 20 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  FOR a IN SELECT value FROM jsonb_array_elements(p_data->'items') LOOP
   IF NOT COALESCE((a->>'host')=ANY(p_hosts),false) OR a->>'country' IS DISTINCT FROM 'BR' OR NOT COALESCE((a->>'marketplace'='amazon' AND a->>'host' IN ('amazon.com.br','www.amazon.com.br') AND a->>'external' ~ '^[A-Z0-9]{10}$') OR (a->>'marketplace'='shopee' AND a->>'host' IN ('shopee.com.br','www.shopee.com.br') AND a->>'external' ~ '^[0-9]{1,24}:[0-9]{1,24}$') OR (a->>'marketplace'='mercadolivre' AND a->>'host'='produto.mercadolivre.com.br' AND a->>'external' ~ '^MLB[0-9]{1,24}$'),false) THEN RAISE EXCEPTION 'invalid' USING ERRCODE='22023'; END IF;
   INSERT INTO public.mp3x_refs(marketplace,country,external_id) VALUES(a->>'marketplace','BR',a->>'external') ON CONFLICT(marketplace,country,external_id) DO UPDATE SET external_id=EXCLUDED.external_id RETURNING id INTO rid;
   IF NOT public.mp87cd_redeem_ok(a->>'redeem',a->>'marketplace') OR position('?' in coalesce(a->>'redeem',''))>0 THEN RAISE EXCEPTION 'invalid' USING ERRCODE='22023'; END IF;
   INSERT INTO public.mp87b_curated(ref_id,title,host,category,price,previous,commission,coupon,extra,redeem,verified,expires) VALUES(rid,a->>'title',a->>'host',a->>'category',(a->>'price')::numeric,(a->>'previous')::numeric,(a->>'commission')::numeric,a->>'coupon',(a->>'extra')::numeric,a->>'redeem',now(),(a->>'expires')::timestamptz)
   ON CONFLICT(ref_id) DO UPDATE SET title=EXCLUDED.title,host=EXCLUDED.host,category=EXCLUDED.category,price=EXCLUDED.price,previous=EXCLUDED.previous,commission=EXCLUDED.commission,coupon=EXCLUDED.coupon,extra=EXCLUDED.extra,redeem=EXCLUDED.redeem,verified=EXCLUDED.verified,expires=EXCLUDED.expires;
  END LOOP;
  RETURN jsonb_build_object('ok',true,'saved',jsonb_array_length(p_data->'items'));
 ELSIF p_op='expire' THEN
  IF NOT COALESCE(p_admin,false) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  DELETE FROM public.mp87b_curated WHERE ref_id=(p_data->>'id')::uuid; RETURN '{"ok":true}';
 ELSIF p_op='coupon' THEN
  rid:=(p_data->>'id')::uuid;
  IF p_data->>'code' IS NULL AND p_data->>'redeem' IS NULL THEN DELETE FROM public.mp87b_coupons WHERE actor_id=p_actor AND ref_id=rid; RETURN '{"ok":true}'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.mp87b_curated c WHERE c.ref_id=rid AND c.expires>now() AND c.host=ANY(p_hosts)) AND NOT EXISTS(SELECT 1 FROM public.mp80a_sources s JOIN public.mp3x_links l ON l.id=s.link_id AND l.owner_id=s.owner_id AND l.ref_id=s.ref_id WHERE s.ref_id=rid AND s.host=ANY(p_hosts) AND l.state='active' AND l.campaign_item_id IS NULL AND l.title=s.title AND public.mp80a_fingerprint(l.original_url)=s.fingerprint AND public.mp3c_plan(s.owner_id) IN ('loja','essencial') AND EXISTS(SELECT 1 FROM public.mp3c_pilot p WHERE p.user_id=s.owner_id AND p.enabled)) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
  SELECT marketplace INTO market FROM public.mp3x_refs WHERE id=rid;
  IF NOT FOUND OR NOT public.mp87cd_redeem_ok(p_data->>'redeem',market) OR (p_data->>'code' IS NOT NULL AND NOT COALESCE((p_data->>'code') ~ '^[A-Za-z0-9_-]{1,40}$',false)) OR NOT COALESCE((p_data->>'hours')::int BETWEEN 1 AND 72,false) THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text,87));
  DELETE FROM public.mp87b_coupons WHERE actor_id=p_actor AND expires<=now();
  IF (SELECT count(*) FROM public.mp87b_coupons WHERE actor_id=p_actor)>=200 AND NOT EXISTS(SELECT 1 FROM public.mp87b_coupons WHERE actor_id=p_actor AND ref_id=rid) THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
  INSERT INTO public.mp87b_coupons(actor_id,ref_id,code,redeem,expires) VALUES(p_actor,rid,p_data->>'code',p_data->>'redeem',now()+make_interval(hours=>(p_data->>'hours')::int)) ON CONFLICT(actor_id,ref_id) DO UPDATE SET code=EXCLUDED.code,redeem=EXCLUDED.redeem,expires=EXCLUDED.expires;
  RETURN '{"ok":true}';
 ELSIF p_op='list' THEN
  term:=coalesce(p_data->>'q','');cat:=p_data->>'category';mode:=p_data->>'mode';offst:=(p_data->>'offset')::int;
  IF length(term)>80 OR cat IS NULL OR cat NOT IN ('all','home','fashion','beauty','tech','baby','sports','pets','other') OR mode IS NULL OR mode NOT IN ('recent','offers','commission','coupons') OR offst IS NULL OR offst NOT BETWEEN 0 AND 200 THEN RETURN '{"ok":false,"code":"invalid"}'; END IF;
  WITH curated AS (SELECT r.id,c.title,r.marketplace,r.country,r.external_id AS external,c.host,c.category,c.price,c.previous,c.commission,c.coupon,c.extra,c.redeem,c.verified,c.expires,true AS curated,c.verified AS sort_at FROM public.mp87b_curated c JOIN public.mp3x_refs r ON r.id=c.ref_id WHERE c.expires>now() AND c.host=ANY(p_hosts)),
  collective AS (SELECT DISTINCT ON(r.id) r.id,s.title,r.marketplace,r.country,r.external_id AS external,s.host,public.mp87cd_category(s.title) AS category,NULL::numeric AS price,NULL::numeric AS previous,NULL::numeric AS commission,NULL::text AS coupon,NULL::numeric AS extra,NULL::text AS redeem,NULL::timestamptz AS verified,NULL::timestamptz AS expires,false AS curated,s.consent_at AS sort_at FROM public.mp80a_sources s JOIN public.mp3x_links l ON l.id=s.link_id AND l.owner_id=s.owner_id AND l.ref_id=s.ref_id JOIN public.mp3x_refs r ON r.id=s.ref_id JOIN public.mp3c_pilot p ON p.user_id=s.owner_id AND p.enabled WHERE s.host=ANY(p_hosts) AND l.state='active' AND l.campaign_item_id IS NULL AND l.title=s.title AND l.country=r.country AND l.marketplace=r.marketplace AND public.mp80a_fingerprint(l.original_url)=s.fingerprint AND public.mp3c_plan(s.owner_id) IN ('loja','essencial') AND NOT EXISTS(SELECT 1 FROM curated c WHERE c.id=r.id) ORDER BY r.id,s.consent_at DESC),
  items AS (SELECT * FROM curated UNION ALL SELECT * FROM collective), page AS (SELECT * FROM items WHERE (term='' OR to_tsvector('simple'::regconfig,title) @@ plainto_tsquery('simple'::regconfig,term)) AND (cat='all' OR category=cat) AND (mode='recent' OR mode='offers' AND previous>price OR mode='commission' AND (commission IS NOT NULL OR extra IS NOT NULL) OR mode='coupons' AND (coupon IS NOT NULL OR redeem IS NOT NULL)) ORDER BY CASE WHEN mode='commission' THEN commission END DESC NULLS LAST, CASE WHEN mode='offers' THEN (previous-price)/NULLIF(previous,0) END DESC NULLS LAST, curated DESC,sort_at DESC,id LIMIT 21 OFFSET offst)
  SELECT coalesce(jsonb_agg((to_jsonb(page)-'sort_at')||jsonb_build_object('myCoupon',pc.code,'myRedeem',pc.redeem,'myCouponExpires',pc.expires,'ownUrl',(SELECT l.original_url FROM public.mp3x_links l WHERE l.owner_id=p_actor AND l.ref_id=page.id AND l.state='active' AND l.campaign_item_id IS NULL ORDER BY l.updated_at DESC LIMIT 1)) ORDER BY CASE WHEN mode='commission' THEN page.commission END DESC NULLS LAST, CASE WHEN mode='offers' THEN (page.previous-page.price)/NULLIF(page.previous,0) END DESC NULLS LAST,page.curated DESC,page.sort_at DESC,page.id),'[]'::jsonb) INTO result FROM page LEFT JOIN public.mp87b_coupons pc ON pc.actor_id=p_actor AND pc.ref_id=page.id AND pc.expires>now();
  RETURN jsonb_build_object('ok',true,'items',result,'admin',coalesce(p_admin,false));
 END IF;
 RETURN '{"ok":false,"code":"invalid"}';
EXCEPTION WHEN data_exception OR check_violation THEN RETURN '{"ok":false,"code":"invalid"}';
END $$;
REVOKE ALL ON FUNCTION public.mp87b_command(uuid,text,jsonb,text[],boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp87b_command(uuid,text,jsonb,text[],boolean) TO service_role;
COMMIT;
