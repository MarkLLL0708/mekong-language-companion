ALTER POLICY "Signed-in users can read credit packs"
ON public.credit_packs
TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND (auth.jwt() ->> 'is_anonymous')::boolean IS FALSE
);
REVOKE SELECT ON public.credit_packs FROM anon;
GRANT SELECT ON public.credit_packs TO authenticated;
