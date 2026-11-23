CREATE TABLE public.live_room_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_slug text NOT NULL,
  user_id uuid,
  display_name text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'comment' CHECK (kind IN ('comment','gift','host')),
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 600),
  gift_emoji text NOT NULL DEFAULT '',
  processed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX live_room_messages_slug_created ON public.live_room_messages (persona_slug, created_at DESC);
GRANT SELECT, INSERT ON public.live_room_messages TO authenticated;
GRANT ALL ON public.live_room_messages TO service_role;
ALTER TABLE public.live_room_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read live rooms" ON public.live_room_messages FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users post own comments" ON public.live_room_messages FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND kind IN ('comment','gift') AND processed = false);

CREATE TABLE public.live_room_state (
  persona_slug text PRIMARY KEY,
  last_host_at timestamptz NOT NULL DEFAULT 'epoch'
);
GRANT ALL ON public.live_room_state TO service_role;
ALTER TABLE public.live_room_state ENABLE ROW LEVEL SECURITY;