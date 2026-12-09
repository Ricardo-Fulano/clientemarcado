-- B75.5E additive: paginated profile posts, authenticated pilot only.
BEGIN;
SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s';
DO $guard$ DECLARE h text; BEGIN
 IF to_regprocedure('public.mp3s_slug_snapshot(uuid,text)') IS NULL OR to_regprocedure('public.mp3f_can_read(uuid,public.mp3f_posts)') IS NULL THEN RAISE EXCEPTION 'B75.5D ausente'; END IF;
 SELECT md5(btrim(replace(prosrc,E'\r\n',E'\n'),E' \t\r\n')) INTO h FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('public.mp3s_slug_page(uuid,text,timestamp with time zone,uuid)');
 IF h IS NOT NULL AND h<>'fb815bddc3831ec7088da1518c2cd8ab' THEN RAISE EXCEPTION 'Funcao B75.5E divergente'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION public.mp3s_slug_page(p_actor uuid,p_slug text,p_before timestamptz,p_before_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE n integer; result jsonb;
BEGIN
 IF p_actor IS NULL OR p_slug IS NULL OR p_slug !~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' OR (p_before IS NULL) <> (p_before_id IS NULL) OR NOT public.mp3f_eligible(p_actor,NULL) THEN RETURN '{"ok":false,"code":"denied"}'; END IF;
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
   SELECT p.id,p.title,p.body,p.created_at,p.video_url,p.discoverable,
    EXISTS(SELECT 1 FROM public.mp3f_media m WHERE m.post_id=p.id) AS has_image,
    (SELECT jsonb_build_object('title',fp.title,'url',fp.original_url,'marketplace',fp.marketplace) FROM public.mp3f_products fp JOIN public.mp3x_links l ON l.id=fp.link_id
      WHERE fp.post_id=p.id AND l.owner_id=p.author AND l.state='active' AND l.title=fp.title AND l.original_url=fp.original_url AND l.marketplace=fp.marketplace AND public.mp3c_plan(p.author) IN ('loja','essencial')) AS product
   FROM public.mp3f_posts p WHERE p.author=e.user_id AND p.community_id IS NULL AND p.state='active' AND (p.discoverable OR p.author=p_actor OR EXISTS(SELECT 1 FROM public.mp3e_edges f WHERE f.actor=p_actor AND f.target=p.author AND f.kind='follow')) AND public.mp3f_can_read(p_actor,p)
   AND (p_before IS NULL OR (p.created_at,p.id)<(p_before,p_before_id))
   ORDER BY p.created_at DESC,p.id DESC LIMIT 10
  ) z),'[]'::jsonb)) INTO result
 FROM public.mp3e_profiles e JOIN public.perfis_publicos v ON v.user_id=e.user_id
 WHERE v.slug=p_slug AND e.visible AND NOT e.suspended AND public.mp3f_eligible(e.user_id,NULL) AND NOT public.mp3f_blocked(p_actor,e.user_id);
 RETURN COALESCE(result,'{"ok":true,"visible":false}'::jsonb);
END;
$fn$;
REVOKE ALL ON FUNCTION public.mp3s_slug_page(uuid,text,timestamptz,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp3s_slug_page(uuid,text,timestamptz,uuid) TO service_role;
COMMIT;
