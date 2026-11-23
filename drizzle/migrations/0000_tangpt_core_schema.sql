CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  age_confirmed boolean NOT NULL DEFAULT false,
  default_region text,
  default_city text,
  age_group text,
  subscription_status text NOT NULL DEFAULT 'free',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Người dùng xem hồ sơ của mình" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Người dùng tạo hồ sơ của mình" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Người dùng cập nhật hồ sơ của mình" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.companions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  region text NOT NULL,
  age_vibe text NOT NULL,
  personality text NOT NULL,
  mode text NOT NULL,
  memory_summary text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companions TO authenticated;
GRANT ALL ON public.companions TO service_role;
ALTER TABLE public.companions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Người dùng xem nhân vật của mình" ON public.companions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Người dùng tạo nhân vật của mình" ON public.companions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Người dùng cập nhật nhân vật của mình" ON public.companions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Người dùng xóa nhân vật của mình" ON public.companions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.reply_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  mode text NOT NULL,
  region text NOT NULL,
  city text NOT NULL,
  age_group text NOT NULL,
  input_text text NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.reply_generations TO authenticated;
GRANT ALL ON public.reply_generations TO service_role;
ALTER TABLE public.reply_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Người dùng xem lịch sử của mình" ON public.reply_generations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Người dùng tạo lịch sử của mình" ON public.reply_generations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Người dùng xóa lịch sử của mình" ON public.reply_generations FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX companions_user_created_idx ON public.companions (user_id, created_at DESC);
CREATE INDEX reply_generations_user_created_idx ON public.reply_generations (user_id, created_at DESC);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS ui_language text NOT NULL DEFAULT 'vi',
  ADD COLUMN IF NOT EXISTS reply_language text NOT NULL DEFAULT 'vi';
ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS chat_language text NOT NULL DEFAULT 'vi';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT 'unspecified';
ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS persona_gender text NOT NULL DEFAULT 'female',
  ADD COLUMN IF NOT EXISTS address_self text NOT NULL DEFAULT 'mình',
  ADD COLUMN IF NOT EXISTS address_other text NOT NULL DEFAULT 'bạn',
  ADD COLUMN IF NOT EXISTS persona_style text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS job text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.companion_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  companion_id uuid NOT NULL REFERENCES public.companions(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.companion_messages TO authenticated;
GRANT ALL ON public.companion_messages TO service_role;
ALTER TABLE public.companion_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Người dùng xem tin nhắn của mình" ON public.companion_messages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Người dùng tạo tin nhắn của mình" ON public.companion_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Người dùng xóa tin nhắn của mình" ON public.companion_messages FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS companion_messages_thread_idx ON public.companion_messages (companion_id, created_at);
CREATE INDEX IF NOT EXISTS companion_messages_user_day_idx ON public.companion_messages (user_id, created_at);

CREATE TABLE public.companion_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid NOT NULL REFERENCES public.companions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  fact text NOT NULL,
  category text NOT NULL DEFAULT 'basic',
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companion_memories TO authenticated;
GRANT ALL ON public.companion_memories TO service_role;
ALTER TABLE public.companion_memories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Người dùng xem trí nhớ của mình" ON public.companion_memories FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Người dùng tạo trí nhớ của mình" ON public.companion_memories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Người dùng cập nhật trí nhớ của mình" ON public.companion_memories FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Người dùng xóa trí nhớ của mình" ON public.companion_memories FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX companion_memories_companion_idx ON public.companion_memories (companion_id, pinned DESC, created_at DESC);

ALTER TABLE public.companions ADD COLUMN last_message_at timestamptz;
ALTER TABLE public.companions ADD COLUMN last_message_preview text NOT NULL DEFAULT '';
ALTER TABLE public.companions ADD COLUMN welcome_enabled boolean NOT NULL DEFAULT true;
CREATE INDEX companion_messages_companion_created_idx ON public.companion_messages (companion_id, created_at DESC);

CREATE TABLE public.voice_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL DEFAULT 'PLACEHOLDER',
  provider text NOT NULL,
  voice_id text NOT NULL DEFAULT 'REPLACE_WITH_VOICE_ID',
  persona_gender text NOT NULL DEFAULT 'female',
  region text NOT NULL DEFAULT 'south',
  age_vibe text NOT NULL DEFAULT 'genz',
  style_prompt text NOT NULL DEFAULT '',
  speed numeric NOT NULL DEFAULT 1.0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT voice_profiles_provider_check CHECK (provider IN ('vbee','cartesia','gemini','elevenlabs')),
  CONSTRAINT voice_profiles_gender_check CHECK (persona_gender IN ('female','male','nonbinary')),
  CONSTRAINT voice_profiles_region_check CHECK (region IN ('north','south','central','mekong')),
  CONSTRAINT voice_profiles_age_check CHECK (age_vibe IN ('genz','27_35'))
);
GRANT ALL ON public.voice_profiles TO service_role;
ALTER TABLE public.voice_profiles ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.voice_profiles IS 'Backend-only curated voice mappings. Client SELECT is forbidden; authenticated server functions select voices.';

CREATE TABLE public.voice_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.voice_profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  "natural" smallint NOT NULL CHECK ("natural" BETWEEN 1 AND 5),
  accent smallint NOT NULL CHECK (accent BETWEEN 1 AND 5),
  keep_listening smallint NOT NULL CHECK (keep_listening BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.voice_ratings TO authenticated;
GRANT ALL ON public.voice_ratings TO service_role;
ALTER TABLE public.voice_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users insert own voice ratings" ON public.voice_ratings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users read own voice ratings" ON public.voice_ratings FOR SELECT TO authenticated USING (auth.uid() = user_id);

ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS voice_profile_id uuid REFERENCES public.voice_profiles(id) ON DELETE SET NULL;

INSERT INTO public.voice_profiles (label, provider, voice_id, persona_gender, region, age_vibe)
SELECT 'PLACEHOLDER', p, 'REPLACE_WITH_VOICE_ID', 'female', r, 'genz'
FROM unnest(ARRAY['vbee','cartesia','gemini','elevenlabs']) AS p,
     unnest(ARRAY['north','south','central','mekong']) AS r;

ALTER TABLE public.companion_messages ADD COLUMN IF NOT EXISTS via text NOT NULL DEFAULT 'text';

CREATE TABLE public.persona_admins (
  user_id uuid PRIMARY KEY,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.persona_admins TO authenticated;
GRANT ALL ON public.persona_admins TO service_role;
ALTER TABLE public.persona_admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read the admin list" ON public.persona_admins FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.is_persona_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.persona_admins WHERE user_id = _user_id)
      OR EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = _user_id
          AND lower(u.email) = 'marklyy0708@gmail.com'
          AND u.email_confirmed_at IS NOT NULL
      )
$$;
GRANT EXECUTE ON FUNCTION public.is_persona_admin(uuid) TO authenticated;

CREATE TABLE public.personas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT '',
  age_vibe text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT 'nam',
  city text NOT NULL DEFAULT '',
  job text NOT NULL DEFAULT '',
  persona_gender text NOT NULL DEFAULT 'female',
  personality text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  backstory text NOT NULL DEFAULT '',
  family text NOT NULL DEFAULT '',
  daily_life text NOT NULL DEFAULT '',
  quirks text NOT NULL DEFAULT '',
  favorite_things text NOT NULL DEFAULT '',
  opinions text NOT NULL DEFAULT '',
  catchphrase text NOT NULL DEFAULT '',
  intro_video_url text NOT NULL DEFAULT '',
  gallery_urls text[] NOT NULL DEFAULT '{}',
  published boolean NOT NULL DEFAULT true,
  is_seed boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.personas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personas TO authenticated;
GRANT ALL ON public.personas TO service_role;
ALTER TABLE public.personas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads published personas" ON public.personas FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "Admins read every persona" ON public.personas FOR SELECT TO authenticated USING (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins create personas" ON public.personas FOR INSERT TO authenticated WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins update personas" ON public.personas FOR UPDATE TO authenticated USING (public.is_persona_admin(auth.uid())) WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins delete personas" ON public.personas FOR DELETE TO authenticated USING (public.is_persona_admin(auth.uid()));
CREATE INDEX personas_region_idx ON public.personas (region, sort_order);

ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS intro_video_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS gallery_urls text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS persona_slug text NOT NULL DEFAULT '';

INSERT INTO public.personas (slug, name, age_vibe, region, city, job, persona_gender, personality, tags, backstory, is_seed, sort_order)
VALUES
  ('thao','Thảo','24','bac','Hà Nội','Thiết kế','female','Tinh tế', ARRAY['tinh tế','cà phê','phố cổ'],'Tinh tế, hay cà phê phố cổ',true,1),
  ('hang','Hằng','27','bac','Hà Nội','Ngân hàng','female','Chín chắn', ARRAY['chín chắn','duyên ngầm','điềm tĩnh'],'Chín chắn, duyên ngầm',true,2),
  ('lan','Lan','23','bac','Hải Phòng','Sinh viên','female','Thẳng tính', ARRAY['thẳng tính','dễ thương','tươi vui'],'Thẳng tính, dễ thương',true,3),
  ('tram','Trâm','23','nam','Sài Gòn','Marketing','female','Năng động', ARRAY['năng động','trà sữa','rooftop'],'Năng động, mê trà sữa và rooftop',true,4),
  ('vy','Vy','26','nam','Sài Gòn','Kế toán','female','Hài hước', ARRAY['hài hước','hay trêu','tinh ý'],'Hài hước, hay trêu',true,5),
  ('nhi','Nhi','22','nam','Vũng Tàu','Phục vụ quán cà phê','female','Hiền', ARRAY['hiền','thích biển','ấm áp'],'Hiền, thích biển',true,6),
  ('ngoc','Ngọc','25','trung','Huế','Giáo viên','female','Dịu dàng', ARRAY['dịu dàng','e ấp','sâu sắc'],'Dịu dàng, e ấp',true,7),
  ('my','My','24','trung','Đà Nẵng','Hướng dẫn viên','female','Thẳng thắn', ARRAY['thẳng','vui','hay đi phượt'],'Thẳng, vui, hay đi phượt',true,8),
  ('mai','Mai','22','tay','Cần Thơ','Sinh viên','female','Hiền', ARRAY['hiền','hào sảng','thân thiện'],'Hiền, hào sảng',true,9),
  ('ut','Út','24','tay','Bến Tre','Chủ shop online','female','Vui tính', ARRAY['vui tính','dễ thương','ấm áp'],'Vui tính, nói chuyện dễ thương',true,10);

CREATE POLICY "Persona admins upload persona media" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'persona-media' AND public.is_persona_admin(auth.uid()));
CREATE POLICY "Persona admins update persona media" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'persona-media' AND public.is_persona_admin(auth.uid()))
WITH CHECK (bucket_id = 'persona-media' AND public.is_persona_admin(auth.uid()));
CREATE POLICY "Persona admins delete persona media" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'persona-media' AND public.is_persona_admin(auth.uid()));

ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS emoji_signature text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS texting_habits jsonb NOT NULL DEFAULT '{"sends_multiple": true, "uses_lowercase": false, "self_corrects": false, "typical_msg_length": "varies"}'::jsonb,
  ADD COLUMN IF NOT EXISTS relationship_stage integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS relationship_score integer NOT NULL DEFAULT 0;
ALTER TABLE public.companion_memories ADD COLUMN IF NOT EXISTS importance_score integer NOT NULL DEFAULT 3;

CREATE TABLE IF NOT EXISTS public.companion_emotional_state (
  companion_id uuid PRIMARY KEY REFERENCES public.companions(id) ON DELETE CASCADE,
  mood text NOT NULL DEFAULT 'neutral',
  energy integer NOT NULL DEFAULT 70,
  affection integer NOT NULL DEFAULT 40,
  last_updated timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companion_emotional_state TO authenticated;
GRANT ALL ON public.companion_emotional_state TO service_role;
ALTER TABLE public.companion_emotional_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their companion state" ON public.companion_emotional_state FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()));
CREATE POLICY "Owners create their companion state" ON public.companion_emotional_state FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()));
CREATE POLICY "Owners update their companion state" ON public.companion_emotional_state FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()));
CREATE POLICY "Owners delete their companion state" ON public.companion_emotional_state FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.persona_image_moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid REFERENCES public.companions(id) ON DELETE CASCADE,
  persona_id uuid REFERENCES public.personas(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'daily',
  image_url text NOT NULL DEFAULT '',
  caption_hint text NOT NULL DEFAULT '',
  times_shown integer NOT NULL DEFAULT 0,
  last_shown_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS persona_image_moments_persona_idx ON public.persona_image_moments (persona_id, category, last_shown_at NULLS FIRST);
GRANT INSERT, UPDATE, DELETE ON public.persona_image_moments TO authenticated;
GRANT ALL ON public.persona_image_moments TO service_role;
ALTER TABLE public.persona_image_moments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins create image moments" ON public.persona_image_moments FOR INSERT TO authenticated WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins update image moments" ON public.persona_image_moments FOR UPDATE TO authenticated USING (public.is_persona_admin(auth.uid())) WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins delete image moments" ON public.persona_image_moments FOR DELETE TO authenticated USING (public.is_persona_admin(auth.uid()));
COMMENT ON TABLE public.persona_image_moments IS 'Backend-selected persona image pool. Client SELECT is forbidden; admin server functions manage the pool.';

CREATE OR REPLACE FUNCTION public.mark_image_moment_shown(_moment_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.persona_image_moments SET times_shown = times_shown + 1, last_shown_at = now() WHERE id = _moment_id;
$$;
GRANT EXECUTE ON FUNCTION public.mark_image_moment_shown(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.decay_companion_emotional_state()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE touched integer;
BEGIN
  UPDATE public.companion_emotional_state
     SET energy = energy + LEAST(2, GREATEST(-2, 70 - energy)),
         affection = affection + LEAST(2, GREATEST(-2, 40 - affection)),
         last_updated = now()
   WHERE last_updated < now() - interval '20 hours';
  GET DIAGNOSTICS touched = ROW_COUNT;
  RETURN touched;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.decay_companion_emotional_state() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decay_companion_emotional_state() TO service_role;

CREATE TABLE public.shared_image_moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'food',
  image_url text NOT NULL DEFAULT '',
  caption_hint text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT, UPDATE, DELETE ON public.shared_image_moments TO authenticated;
GRANT ALL ON public.shared_image_moments TO service_role;
ALTER TABLE public.shared_image_moments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins create shared image moments" ON public.shared_image_moments FOR INSERT TO authenticated WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins update shared image moments" ON public.shared_image_moments FOR UPDATE TO authenticated USING (public.is_persona_admin(auth.uid())) WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins delete shared image moments" ON public.shared_image_moments FOR DELETE TO authenticated USING (public.is_persona_admin(auth.uid()));
COMMENT ON TABLE public.shared_image_moments IS 'Backend-selected shared image pool. Client SELECT is forbidden; admin server functions manage the pool.';

CREATE TABLE public.companion_image_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid REFERENCES public.companions(id) ON DELETE CASCADE,
  image_source text NOT NULL DEFAULT 'shared',
  image_id uuid,
  shown_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX companion_image_history_recent_idx ON public.companion_image_history (companion_id, shown_at DESC);
GRANT SELECT, INSERT, DELETE ON public.companion_image_history TO authenticated;
GRANT ALL ON public.companion_image_history TO service_role;
ALTER TABLE public.companion_image_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their companion image history" ON public.companion_image_history FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.companions c WHERE c.id = companion_image_history.companion_id AND c.user_id = auth.uid()));
CREATE POLICY "Owners log their companion image history" ON public.companion_image_history FOR INSERT TO authenticated WITH CHECK (EXISTS (
    SELECT 1 FROM public.companions c WHERE c.id = companion_image_history.companion_id AND c.user_id = auth.uid()));
CREATE POLICY "Admins read all companion image history" ON public.companion_image_history FOR SELECT TO authenticated USING (public.is_persona_admin(auth.uid()));

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS user_gender text NOT NULL DEFAULT 'unspecified';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS default_target_gender text NOT NULL DEFAULT 'unspecified';
COMMENT ON COLUMN public.profiles.gender IS 'DEPRECATED: replaced by user_gender (set together with default_target_gender)';
ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS user_gender text NOT NULL DEFAULT '';
ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS target_gender text NOT NULL DEFAULT '';