-- B8586: persistent queue; scheduling deliberately reuses the existing Feed RPC.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
CREATE TABLE IF NOT EXISTS public.mp86_queue(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 link_id uuid NOT NULL REFERENCES public.mp3x_links(id) ON DELETE CASCADE,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','scheduled','published','failed')),
 due_at timestamptz, snapshot text, caption text NOT NULL DEFAULT '' CHECK(char_length(caption)<=1500),
 post_id uuid, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_id,link_id), CHECK(state<>'scheduled' OR (due_at IS NOT NULL AND snapshot IS NOT NULL))
);
ALTER TABLE public.mp86_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mp86_queue FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX IF NOT EXISTS mp86_queue_due ON public.mp86_queue(due_at,id) WHERE state='scheduled';
CREATE INDEX IF NOT EXISTS mp86_queue_owner ON public.mp86_queue(owner_id,created_at,id);
CREATE OR REPLACE FUNCTION public.mp86_allowed(a uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(a IS NOT NULL AND public.mp3c_plan(a) IN ('loja','essencial') AND public.mp3f_eligible(a,NULL) AND EXISTS(SELECT 1 FROM public.perfis WHERE user_id=a AND modalidade_acesso='interno'),false)
$$;
REVOKE ALL ON FUNCTION public.mp86_allowed(uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mp86_command(p_actor uuid,p_op text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE q public.mp86_queue%ROWTYPE; l public.mp3x_links%ROWTYPE; ts timestamptz; txt text; ident uuid; items jsonb;
 denied constant jsonb:='{"ok":false,"code":"denied"}'; invalid constant jsonb:='{"ok":false,"code":"invalid"}'; limited constant jsonb:='{"ok":false,"code":"limit"}';
BEGIN
 IF NOT public.mp86_allowed(p_actor) OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' THEN RETURN denied; END IF;
 IF p_op='list' THEN
  SELECT COALESCE(jsonb_agg(to_jsonb(z) ORDER BY z.created_at,z.id),'[]'::jsonb) INTO items FROM (SELECT q1.id,q1.link_id AS "productId",l1.title,q1.state,q1.due_at AS "dueAt",q1.created_at,l1.state='active' AS active,md5(jsonb_build_array(l1.original_url,l1.title,l1.marketplace,l1.country)::text) AS version FROM public.mp86_queue q1 JOIN public.mp3x_links l1 ON l1.id=q1.link_id AND l1.owner_id=p_actor WHERE q1.owner_id=p_actor ORDER BY q1.created_at,q1.id LIMIT 20) z;
  RETURN jsonb_build_object('ok',true,'items',items);
 END IF;
 IF p_op NOT IN ('add','remove','schedule','cancel') OR p_op IS NULL THEN RETURN invalid; END IF;
 -- Same actor serialized; cannot create more than 20 queue items or schedule simultaneous posts.
 PERFORM pg_advisory_xact_lock(hashtextextended('mp86-actor:'||p_actor::text,0));
 IF NOT public.mp86_allowed(p_actor) THEN RETURN denied; END IF;
 ident:=(p_data->>'id')::uuid; IF ident IS NULL THEN RETURN invalid; END IF;
 IF p_op='add' THEN
  SELECT * INTO l FROM public.mp3x_links WHERE id=ident AND owner_id=p_actor AND state='active'; IF NOT FOUND THEN RETURN denied; END IF;
  IF EXISTS(SELECT 1 FROM public.mp86_queue WHERE owner_id=p_actor AND link_id=ident) THEN RETURN '{"ok":true}'; END IF;
  IF (SELECT count(*) FROM public.mp86_queue WHERE owner_id=p_actor)>=20 THEN RETURN limited; END IF;
  INSERT INTO public.mp86_queue(owner_id,link_id) VALUES(p_actor,ident) ON CONFLICT(owner_id,link_id) DO NOTHING;
  RETURN '{"ok":true}';
 END IF;
 SELECT * INTO q FROM public.mp86_queue WHERE id=ident AND owner_id=p_actor FOR UPDATE; IF NOT FOUND THEN RETURN denied; END IF;
 IF p_op='remove' THEN
  IF q.state='scheduled' THEN RETURN invalid; END IF;
  DELETE FROM public.mp86_queue WHERE id=q.id; RETURN '{"ok":true}';
 END IF;
 IF p_op='cancel' THEN
  IF q.state<>'scheduled' THEN RETURN invalid; END IF;
  UPDATE public.mp86_queue SET state='pending',due_at=NULL,snapshot=NULL,caption='',updated_at=now() WHERE id=q.id; RETURN '{"ok":true}';
 END IF;
 IF q.state<>'pending' OR p_data->'consent' IS DISTINCT FROM 'true'::jsonb THEN RETURN invalid; END IF;
 ts:=(p_data->>'dueAt')::timestamptz; txt:=COALESCE(p_data->>'caption','');
 IF ts IS NULL OR ts<now()+interval '4 minutes' OR ts>now()+interval '30 days' OR char_length(txt)>1500 OR txt ~* '(https?://|www\.|[[:alnum:]_.%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,})' THEN RETURN invalid; END IF;
 SELECT * INTO l FROM public.mp3x_links WHERE id=q.link_id AND owner_id=p_actor AND state='active'; IF NOT FOUND THEN RETURN denied; END IF;
 IF p_data->>'version' IS DISTINCT FROM md5(jsonb_build_array(l.original_url,l.title,l.marketplace,l.country)::text) THEN RETURN invalid; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.mp3e_profiles WHERE user_id=p_actor AND visible AND NOT suspended) THEN RETURN denied; END IF;
 IF EXISTS(SELECT 1 FROM public.mp86_queue WHERE owner_id=p_actor AND state='scheduled' AND abs(extract(epoch FROM due_at-ts))<900) THEN RETURN limited; END IF;
 UPDATE public.mp86_queue SET state='scheduled',due_at=ts,snapshot=md5(jsonb_build_array(l.original_url,l.title,l.marketplace,l.country)::text),caption=txt,updated_at=now() WHERE id=q.id;
 RETURN '{"ok":true}';
EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow THEN RETURN invalid;
END $$;
REVOKE ALL ON FUNCTION public.mp86_command(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp86_command(uuid,text,jsonb) TO service_role;
-- One transaction per bounded batch. The same transaction commits post and final state.
-- No direct insert into Feed, no external send, no remote media download, no implicit retry after failure.
CREATE OR REPLACE FUNCTION public.mp86_run() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE q public.mp86_queue%ROWTYPE; l public.mp3x_links%ROWTYPE; r jsonb; n int:=0; failed int:=0;
BEGIN
 IF NOT pg_try_advisory_xact_lock(hashtextextended('mp86-worker',0)) THEN RETURN '{"ok":true,"busy":true}'; END IF;
 -- Acquire the Feed mutation lock before row locks, matching the existing publication path.
 IF NOT pg_try_advisory_xact_lock(hashtextextended('mp3e-mutation',0)) THEN RETURN '{"ok":true,"busy":true}'; END IF;
 FOR q IN SELECT * FROM public.mp86_queue WHERE state='scheduled' AND due_at<=now() ORDER BY due_at,id LIMIT 5 FOR UPDATE SKIP LOCKED LOOP
  BEGIN
   SELECT * INTO l FROM public.mp3x_links WHERE id=q.link_id AND owner_id=q.owner_id AND state='active' FOR SHARE;
   IF NOT FOUND OR NOT public.mp86_allowed(q.owner_id) OR q.due_at<now()-interval '24 hours' OR q.snapshot IS DISTINCT FROM md5(jsonb_build_array(l.original_url,l.title,l.marketplace,l.country)::text) THEN
    UPDATE public.mp86_queue SET state='failed',updated_at=now() WHERE id=q.id; failed:=failed+1; CONTINUE;
   END IF;
   r:=public.mp3f_b79_media_command(q.owner_id,'create',jsonb_build_object('kind','product','title',l.title,'body',q.caption,'options','[]'::jsonb,'consent',true,'discoverable',true,'productId',l.id,'productConsent',true));
   IF r->'ok' IS DISTINCT FROM 'true'::jsonb OR r->>'id' IS NULL THEN RAISE EXCEPTION 'publication refused'; END IF;
   UPDATE public.mp86_queue SET state='published',post_id=(r->>'id')::uuid,updated_at=now() WHERE id=q.id; n:=n+1;
  EXCEPTION WHEN OTHERS THEN
   -- Subtransaction rolls back any partial publication before marking failure.
   UPDATE public.mp86_queue SET state='failed',updated_at=now() WHERE id=q.id; failed:=failed+1;
  END;
 END LOOP;
 RETURN jsonb_build_object('ok',true,'published',n,'failed',failed);
END $$;
REVOKE ALL ON FUNCTION public.mp86_run() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mp86_run() TO service_role;
COMMIT;
