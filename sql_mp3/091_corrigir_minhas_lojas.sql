-- B91: correct nullable price constraint; no data removal, no RPC change.
BEGIN;
SET LOCAL lock_timeout='5s';
DO $$
DECLARE c record; old_count integer:=0;
BEGIN
 FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND contype='c' AND conname<>'mp91_previous_valid' AND pg_get_constraintdef(oid) ILIKE '%previous > price%' AND pg_get_constraintdef(oid) ILIKE '%price IS NOT NULL%' LOOP
  EXECUTE format('ALTER TABLE public.mp88_group_posts DROP CONSTRAINT %I',c.conname); old_count:=old_count+1;
 END LOOP;
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.mp88_group_posts'::regclass AND conname='mp91_previous_valid') THEN
  IF old_count<>1 THEN RAISE EXCEPTION 'B91: restrição original não localizada de forma inequívoca'; END IF;
  ALTER TABLE public.mp88_group_posts ADD CONSTRAINT mp91_previous_valid CHECK (previous IS NULL OR (price IS NOT NULL AND previous>price AND previous<=1000000));
 END IF;
END $$;
-- Only reclassify legacy clothing titles still in Outros.
UPDATE public.mp88_group_posts SET category='fashion' WHERE category='other' AND title ~* '(^|[^[:alnum:]])(cropped|saia|saias|suplex|alfaiataria|vestido|vestidos)([^[:alnum:]]|$)';
NOTIFY pgrst,'reload schema';
COMMIT;
