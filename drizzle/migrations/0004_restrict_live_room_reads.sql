DROP POLICY IF EXISTS "Signed-in users read live rooms" ON public.live_room_messages;
REVOKE SELECT ON public.live_room_messages FROM anon;
CREATE POLICY "Registered users read recent live room messages"
ON public.live_room_messages FOR SELECT TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND created_at > now() - interval '24 hours'
);