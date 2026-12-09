-- B75.5D: new read-only social snapshot for authenticated pilot. No existing function replaced.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $guard$ DECLARE h text; BEGIN
 IF to_regprocedure('public.mp3f_eligible(uuid,uuid)') IS NULL OR to_regprocedure('public.mp3f_can_read(uuid,public.mp3f_posts)') IS NULL OR to_regprocedure('public.mp3f_blocked(uuid,uuid)') IS NULL OR to_regprocedure('public.mp3e_command(uuid,text,jsonb,boolean)') IS NULL OR to_regclass('public.mp3f_products') IS NULL OR to_regclass('public.mp3f_media') IS NULL THEN RAISE EXCEPTION 'Dependencias B75.4B ausentes'; END IF;
 SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) INTO h FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp3s_slug_snapshot(uuid,text)');
 IF h IS NOT NULL AND h<>'35499b7b1d737cddd7a18bf113f63c54' THEN RAISE EXCEPTION 'Funcao B75.5D divergente'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION public.mp3s_slug_snapshot(p_actor uuid,p_slug text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE n integer; result jsonb;
BEGIN
 IF p_actor IS NULL OR p_slug IS NULL OR p_slug !~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' OR NOT public.mp3f_eligible(p_actor,NULL) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
 -- Reuse existing Feed quota, not a new unbounded read channel.
 DELETE FROM public.mp3f_budget WHERE actor=p_actor AND day<(now() AT TIME ZONE 'UTC')::date;
 INSERT INTO public.mp3f_budget(actor,day,kind,amount) VALUES(p_actor,(now() AT TIME ZONE 'UTC')::date,'read',1)
 ON CONFLICT(actor,day,kind) DO UPDATE SET amount=public.mp3f_budget.amount+1 WHERE public.mp3f_budget.amount<300 RETURNING amount INTO n;
 IF n IS NULL THEN RETURN '{"ok":false,"code":"limit"}'; END IF;
 -- One snapshot; no private content, follower identities or private profile fields.
 SELECT jsonb_build_object('ok',true,'visible',true,'own',p_actor=e.user_id,
  'followed',EXISTS(SELECT 1 FROM public.mp3e_edges f WHERE f.actor=p_actor AND f.target=e.user_id AND f.kind='follow'),
  'followers',(SELECT count(*) FROM public.mp3e_edges f WHERE f.target=e.user_id AND f.kind='follow' AND public.mp3f_eligible(f.actor,NULL) AND NOT public.mp3f_blocked(f.actor,e.user_id)),
  'following',(SELECT count(*) FROM public.mp3e_edges f JOIN public.mp3e_profiles ep ON ep.user_id=f.target WHERE f.actor=e.user_id AND f.kind='follow' AND ep.visible AND NOT ep.suspended AND public.mp3f_eligible(f.target,NULL) AND NOT public.mp3f_blocked(f.target,e.user_id)),
  'items',COALESCE((SELECT jsonb_agg(to_jsonb(z) ORDER BY z.created_at DESC,z.id DESC) FROM (
   SELECT p.id,p.title,p.body,p.created_at,p.video_url,
    EXISTS(SELECT 1 FROM public.mp3f_media m WHERE m.post_id=p.id) AS has_image,
    (SELECT jsonb_build_object('title',fp.title,'url',fp.original_url,'marketplace',fp.marketplace) FROM public.mp3f_products fp JOIN public.mp3x_links l ON l.id=fp.link_id
      WHERE fp.post_id=p.id AND l.owner_id=p.author AND l.state='active' AND l.title=fp.title AND l.original_url=fp.original_url AND l.marketplace=fp.marketplace AND public.mp3c_plan(p.author) IN ('loja','essencial')) AS product
   FROM public.mp3f_posts p WHERE p.author=e.user_id AND p.community_id IS NULL AND p.state='active' AND p.discoverable AND public.mp3f_can_read(p_actor,p)
   ORDER BY p.created_at DESC,p.id DESC LIMIT 3
  ) z),'[]'::jsonb)) INTO result
 FROM public.mp3e_profiles e JOIN public.perfis_publicos v ON v.user_id=e.user_id
 WHERE v.slug=p_slug AND e.visible AND NOT e.suspended AND public.mp3f_eligible(e.user_id,NULL) AND NOT public.mp3f_blocked(p_actor,e.user_id);
 RETURN COALESCE(result,'{"ok":true,"visible":false}'::jsonb);
END;
$fn$;
REVOKE ALL ON FUNCTION public.mp3s_slug_snapshot(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3s_slug_snapshot(uuid,text) TO service_role;
COMMIT;
