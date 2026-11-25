CREATE TABLE public.drama_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  topic text NOT NULL DEFAULT '',
  cast_names text[] NOT NULL DEFAULT '{}',
  access text NOT NULL DEFAULT 'free',
  unlocked boolean NOT NULL DEFAULT false,
  lines_shown integer NOT NULL DEFAULT 0,
  ending text NOT NULL DEFAULT '',
  headline text NOT NULL DEFAULT '',
  quote text NOT NULL DEFAULT '',
  heat integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT false,
  votes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.drama_rooms TO authenticated;
GRANT ALL ON public.drama_rooms TO service_role;
ALTER TABLE public.drama_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read own rooms" ON public.drama_rooms FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Signed-in read hall of fame" ON public.drama_rooms FOR SELECT TO authenticated USING (published);
CREATE INDEX drama_rooms_user_day ON public.drama_rooms (user_id, created_at DESC);
CREATE INDEX drama_rooms_published ON public.drama_rooms (published, created_at DESC) WHERE published;

CREATE TABLE public.drama_votes (
  room_id uuid NOT NULL REFERENCES public.drama_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);
GRANT SELECT ON public.drama_votes TO authenticated;
GRANT ALL ON public.drama_votes TO service_role;
ALTER TABLE public.drama_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own votes" ON public.drama_votes FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.drama_has_pass(_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _uid AND (
    (p.plan_tier IN ('video_pass','intimate_pass') AND p.plan_expires_at > now()) OR p.subscription_status = 'pro'))
$$;

CREATE OR REPLACE FUNCTION public.start_drama_room(_topic text, _cast text[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); acc text; used int; rid uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF public.drama_has_pass(uid) THEN acc := 'pass';
  ELSE
    SELECT count(*) INTO used FROM public.drama_rooms WHERE user_id = uid AND access = 'free'
      AND (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
    acc := CASE WHEN used = 0 THEN 'free' ELSE 'locked' END;
  END IF;
  INSERT INTO public.drama_rooms (user_id, topic, cast_names, access, unlocked)
  VALUES (uid, left(coalesce(_topic,''), 200), coalesce(_cast[1:6], '{}'), acc, acc = 'pass') RETURNING id INTO rid;
  RETURN jsonb_build_object('room_id', rid, 'access', acc, 'unlocked', acc = 'pass');
END $$;

CREATE OR REPLACE FUNCTION public.unlock_drama_room(_room_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); r public.drama_rooms; bal int;
BEGIN
  SELECT * INTO r FROM public.drama_rooms WHERE id = _room_id AND user_id = uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  IF r.unlocked THEN RETURN jsonb_build_object('ok', true, 'balance', (SELECT balance FROM public.credit_wallets WHERE user_id = uid)); END IF;
  IF public.drama_has_pass(uid) THEN
    UPDATE public.drama_rooms SET unlocked = true, access = 'pass' WHERE id = _room_id;
    RETURN jsonb_build_object('ok', true);
  END IF;
  SELECT balance INTO bal FROM public.credit_wallets WHERE user_id = uid FOR UPDATE;
  IF coalesce(bal, 0) < 50 THEN RETURN jsonb_build_object('ok', false, 'reason', 'insufficient', 'balance', coalesce(bal,0)); END IF;
  UPDATE public.credit_wallets SET balance = balance - 50, updated_at = now() WHERE user_id = uid;
  UPDATE public.drama_rooms SET unlocked = true, access = 'paid' WHERE id = _room_id;
  RETURN jsonb_build_object('ok', true, 'balance', bal - 50);
END $$;

-- Server-side gate: free/locked rooms may show at most 10 character messages and never take user moves.
CREATE OR REPLACE FUNCTION public.drama_room_turn(_room_id uuid, _user_move boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); r public.drama_rooms; cap int;
BEGIN
  SELECT * INTO r FROM public.drama_rooms WHERE id = _room_id AND user_id = uid FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('allowed', false, 'reason', 'not_found'); END IF;
  IF r.unlocked THEN RETURN jsonb_build_object('allowed', true, 'remaining', 99); END IF;
  IF r.access = 'locked' THEN RETURN jsonb_build_object('allowed', false, 'reason', 'locked'); END IF;
  IF _user_move THEN RETURN jsonb_build_object('allowed', false, 'reason', 'spectator'); END IF;
  cap := 10 - r.lines_shown;
  IF cap <= 0 THEN RETURN jsonb_build_object('allowed', false, 'reason', 'limit'); END IF;
  RETURN jsonb_build_object('allowed', true, 'remaining', cap);
END $$;

CREATE OR REPLACE FUNCTION public.drama_room_record(_room_id uuid, _lines int) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.drama_rooms SET lines_shown = lines_shown + greatest(0, least(_lines, 10))
  WHERE id = _room_id AND user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.publish_drama_room(_room_id uuid, _headline text, _quote text, _ending text, _heat int) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.drama_rooms SET published = true, headline = left(_headline, 200), quote = left(_quote, 300),
    ending = left(_ending, 200), heat = greatest(0, least(_heat, 100))
  WHERE id = _room_id AND user_id = auth.uid() AND unlocked;
  RETURN FOUND;
END $$;

CREATE OR REPLACE FUNCTION public.vote_drama_room(_room_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.drama_rooms WHERE id = _room_id AND published) THEN RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.drama_votes (room_id, user_id) VALUES (_room_id, auth.uid()) ON CONFLICT DO NOTHING;
  IF FOUND THEN UPDATE public.drama_rooms SET votes = votes + 1 WHERE id = _room_id; END IF;
  SELECT votes INTO n FROM public.drama_rooms WHERE id = _room_id;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.drama_has_pass(uuid), public.start_drama_room(text, text[]), public.unlock_drama_room(uuid),
  public.drama_room_turn(uuid, boolean), public.drama_room_record(uuid, int), public.publish_drama_room(uuid, text, text, text, int),
  public.vote_drama_room(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_drama_room(text, text[]), public.unlock_drama_room(uuid),
  public.drama_room_turn(uuid, boolean), public.drama_room_record(uuid, int), public.publish_drama_room(uuid, text, text, text, int),
  public.vote_drama_room(uuid) TO authenticated;