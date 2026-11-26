-- Read-only access regression: registered customers see the shared catalog;
-- guest sessions cannot read it; registered tokens may omit the guest marker.
-- No records are changed. Run with a connection allowed to SET ROLE.
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.credit_packs) THEN
    RAISE EXCEPTION 'Registered customers must retain catalog access';
  END IF;
END $$;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":true}', true);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.credit_packs) THEN
    RAISE EXCEPTION 'Guest sessions must not see credit packs';
  END IF;
END $$;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.credit_packs) THEN
    RAISE EXCEPTION 'Registered tokens without a guest marker retain access';
  END IF;
  IF has_table_privilege('anon', 'public.credit_packs', 'SELECT') THEN
    RAISE EXCEPTION 'Signed-out catalog reads must remain revoked';
  END IF;
END $$;
ROLLBACK;
