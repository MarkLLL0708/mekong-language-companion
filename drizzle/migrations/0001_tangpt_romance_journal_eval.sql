ALTER TABLE public.personas
  ADD COLUMN IF NOT EXISTS character_romance_style text NOT NULL DEFAULT 'ấm áp, tinh tế, tiến triển tự nhiên';
ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS character_romance_style text NOT NULL DEFAULT 'ấm áp, tinh tế, tiến triển tự nhiên',
  ADD COLUMN IF NOT EXISTS romance_intensity integer NOT NULL DEFAULT 0;

UPDATE public.personas
SET character_romance_style = CASE
  WHEN personality ~* '(tinh nghịch|hài hước|vui tính|năng động)' THEN 'tinh nghịch, hay trêu, dùng ẩn ý vừa phải'
  WHEN personality ~* '(thẳng|cá tính|tự tin)' THEN 'tự tin, trực tiếp, chủ động nhưng tôn trọng'
  WHEN personality ~* '(dịu|hiền|e ấp)' THEN 'rụt rè vừa phải, ấm áp, mở lòng dần dần'
  WHEN personality ~* '(chín chắn|tinh tế|điềm tĩnh)' THEN 'chín chắn, tinh tế, thừa nhận cảm xúc rõ ràng'
  ELSE 'ấm áp, tinh tế, tiến triển tự nhiên'
END
WHERE character_romance_style = 'ấm áp, tinh tế, tiến triển tự nhiên';

ALTER TABLE public.companions ADD CONSTRAINT companions_romance_intensity_range CHECK (romance_intensity BETWEEN 0 AND 6);
COMMENT ON COLUMN public.personas.character_romance_style IS 'Distinct adult romantic communication style for this persona.';
COMMENT ON COLUMN public.companions.character_romance_style IS 'Snapshot of the persona romantic style for this conversation.';
COMMENT ON COLUMN public.companions.romance_intensity IS 'Dynamic adult-romance conversation intensity from 0 neutral to 6 emotionally intimate.';

CREATE OR REPLACE FUNCTION public.validate_adult_persona_age()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE parsed_age integer;
BEGIN
  IF NEW.published THEN
    IF NEW.age_vibe !~ '^\s*[0-9]{2}\s*$' THEN
      RAISE EXCEPTION 'Published romantic personas require an explicit adult age from 18 to 99';
    END IF;
    parsed_age := trim(NEW.age_vibe)::integer;
    IF parsed_age < 18 OR parsed_age > 99 THEN
      RAISE EXCEPTION 'Published romantic personas require an explicit adult age from 18 to 99';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_adult_persona_age_before_write
BEFORE INSERT OR UPDATE OF age_vibe, published ON public.personas
FOR EACH ROW EXECUTE FUNCTION public.validate_adult_persona_age();

CREATE OR REPLACE FUNCTION public.protect_subscription_status()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated','anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.subscription_status := 'free';
    ELSIF NEW.subscription_status IS DISTINCT FROM OLD.subscription_status THEN
      NEW.subscription_status := OLD.subscription_status;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER protect_subscription_status_trg BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_subscription_status();

CREATE TABLE public.usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT usage_events_kind_check CHECK (kind = ANY (ARRAY['companion','rizz','video_call_minute','video_call_overage_minute']))
);
GRANT SELECT ON public.usage_events TO authenticated;
GRANT ALL ON public.usage_events TO service_role;
ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own usage" ON public.usage_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX usage_events_user_kind_time ON public.usage_events (user_id, kind, created_at DESC);

CREATE OR REPLACE FUNCTION public.record_usage(_kind text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  INSERT INTO public.usage_events (user_id, kind) VALUES (auth.uid(), _kind);
END; $$;
REVOKE ALL ON FUNCTION public.record_usage(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_usage(text) TO authenticated;

CREATE TABLE public.companion_journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid NOT NULL REFERENCES public.companions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  entry_date date NOT NULL DEFAULT current_date,
  content text NOT NULL,
  mood_tag text NOT NULL DEFAULT 'bình yên',
  image_source text CHECK (image_source IN ('shared','persona')),
  image_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (companion_id, entry_date)
);
CREATE INDEX companion_journal_entries_companion_idx ON public.companion_journal_entries (companion_id, entry_date DESC);
GRANT SELECT ON public.companion_journal_entries TO authenticated;
GRANT ALL ON public.companion_journal_entries TO service_role;
ALTER TABLE public.companion_journal_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own companion journal" ON public.companion_journal_entries FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.delete_user_account_data(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM public.companion_journal_entries WHERE user_id = _user_id;
  DELETE FROM public.companion_messages WHERE user_id = _user_id;
  DELETE FROM public.companion_memories WHERE user_id = _user_id;
  DELETE FROM public.voice_ratings WHERE user_id = _user_id;
  DELETE FROM public.reply_generations WHERE user_id = _user_id;
  DELETE FROM public.companions WHERE user_id = _user_id;
  DELETE FROM public.persona_admins WHERE user_id = _user_id;
  DELETE FROM public.profiles WHERE id = _user_id;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_user_account_data(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_account_data(uuid) TO service_role;

CREATE TABLE public.persona_moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_id uuid NOT NULL REFERENCES public.personas(id) ON DELETE CASCADE,
  caption text NOT NULL DEFAULT '',
  image_source text NOT NULL CHECK (image_source IN ('shared','persona')),
  image_id uuid NOT NULL,
  posted_at timestamptz NOT NULL DEFAULT now(),
  published boolean NOT NULL DEFAULT true
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.persona_moments TO authenticated;
GRANT ALL ON public.persona_moments TO service_role;
ALTER TABLE public.persona_moments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read published moments" ON public.persona_moments FOR SELECT TO authenticated USING (published OR public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins create moments" ON public.persona_moments FOR INSERT TO authenticated WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins update moments" ON public.persona_moments FOR UPDATE TO authenticated USING (public.is_persona_admin(auth.uid())) WITH CHECK (public.is_persona_admin(auth.uid()));
CREATE POLICY "Admins delete moments" ON public.persona_moments FOR DELETE TO authenticated USING (public.is_persona_admin(auth.uid()));
CREATE INDEX persona_moments_persona_idx ON public.persona_moments (persona_id, posted_at DESC);

ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS vidu_avatar_image_url text NOT NULL DEFAULT '';
ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS video_call_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.personas ADD COLUMN IF NOT EXISTS vidu_avatar_image_url text NOT NULL DEFAULT '';
ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS intimate_mode boolean NOT NULL DEFAULT false;

CREATE TABLE public.evaluation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID NOT NULL,
  persona_slug TEXT NOT NULL,
  model TEXT NOT NULL,
  scenario_id TEXT NOT NULL,
  scenario_label TEXT NOT NULL,
  scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  overall_comment TEXT NOT NULL DEFAULT '',
  transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
  judge_model TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.evaluation_runs TO authenticated;
GRANT ALL ON public.evaluation_runs TO service_role;
ALTER TABLE public.evaluation_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Persona admins can read evaluation runs" ON public.evaluation_runs FOR SELECT TO authenticated USING (public.is_persona_admin(auth.uid()));
CREATE POLICY "Persona admins can insert evaluation runs" ON public.evaluation_runs FOR INSERT TO authenticated WITH CHECK (public.is_persona_admin(auth.uid()) AND created_by = auth.uid());