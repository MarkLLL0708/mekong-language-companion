DROP POLICY IF EXISTS "Anyone can read credit packs" ON public.credit_packs;
REVOKE SELECT ON public.credit_packs FROM anon;
GRANT SELECT ON public.credit_packs TO authenticated;
CREATE POLICY "Signed-in users can read credit packs" ON public.credit_packs FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);