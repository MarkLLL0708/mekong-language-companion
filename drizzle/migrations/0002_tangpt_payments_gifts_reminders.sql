CREATE TABLE public.credit_packs (
  pack_type text PRIMARY KEY,
  name_vi text NOT NULL,
  name_en text NOT NULL,
  price_vnd integer NOT NULL,
  duration_days integer NOT NULL,
  description_vi text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  included_video_minutes integer NOT NULL DEFAULT 0,
  recommended boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  credits integer
);
GRANT SELECT ON public.credit_packs TO anon, authenticated;
GRANT ALL ON public.credit_packs TO service_role;
ALTER TABLE public.credit_packs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read credit packs" ON public.credit_packs FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.credit_packs (pack_type, name_vi, name_en, price_vnd, duration_days, description_vi, description_en, included_video_minutes, recommended, sort_order, credits) VALUES
('video_pass', 'Gói Video 30 ngày', 'Video Pass 30 days', 349000, 30, 'Trò chuyện thoải mái + 15 phút gọi video/tháng', 'Generous chatting + 15 video minutes/month', 15, false, 1, NULL),
('intimate_pass', 'Gói Thân Mật 30 ngày', 'Intimate Pass 30 days', 499000, 30, 'Trò chuyện thoải mái + 25 phút gọi video/tháng + Chế độ thân mật + Nhật ký', 'Generous chatting + 25 video minutes/month + Intimate Mode + Journal', 25, true, 2, NULL),
('credits_50','50 xu quà','50 gift credits',50000,30,'Đủ cho vài ly cà phê và hoa hồng','Enough for a few coffees and roses',0,false,10,50),
('credits_110','110 xu quà','110 gift credits',100000,30,'Tặng thêm 10 xu','Includes 10 bonus credits',0,false,11,110),
('credits_230','230 xu quà','230 gift credits',200000,30,'Tặng thêm 30 xu','Includes 30 bonus credits',0,true,12,230),
('credits_600','600 xu quà','600 gift credits',500000,30,'Tặng thêm 100 xu','Includes 100 bonus credits',0,false,13,600);

ALTER TABLE public.profiles ADD COLUMN plan_tier text NOT NULL DEFAULT 'free';
ALTER TABLE public.profiles ADD COLUMN plan_expires_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN plan_started_at timestamptz;

CREATE OR REPLACE FUNCTION public.protect_subscription_status()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('authenticated','anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.subscription_status := 'free';
      NEW.plan_tier := 'free';
      NEW.plan_expires_at := NULL;
      NEW.plan_started_at := NULL;
    ELSE
      NEW.subscription_status := OLD.subscription_status;
      NEW.plan_tier := OLD.plan_tier;
      NEW.plan_expires_at := OLD.plan_expires_at;
      NEW.plan_started_at := OLD.plan_started_at;
    END IF;
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.expire_plan_tiers()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE n integer;
BEGIN
  UPDATE public.profiles SET plan_tier = 'free', plan_expires_at = NULL, plan_started_at = NULL, updated_at = now()
  WHERE plan_tier <> 'free' AND plan_expires_at IS NOT NULL AND plan_expires_at <= now();
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END; $$;
REVOKE EXECUTE ON FUNCTION public.expire_plan_tiers() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_plan_tiers() TO service_role;

CREATE TABLE public.payment_claims (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 order_code text NOT NULL UNIQUE DEFAULT ('TG' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,16))),
 pack_type text NOT NULL REFERENCES public.credit_packs(pack_type), amount_vnd integer NOT NULL CHECK(amount_vnd>0),
 duration_days integer NOT NULL CHECK(duration_days>0), status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed')),
 created_at timestamptz NOT NULL DEFAULT now(), confirmed_at timestamptz, confirmed_by uuid, confirmation_source text, review_note text,
 credits integer
);
GRANT SELECT ON public.payment_claims TO authenticated;
GRANT ALL ON public.payment_claims TO service_role;
ALTER TABLE public.payment_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY claims_read ON public.payment_claims FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_persona_admin(auth.uid()));

CREATE TABLE public.bank_transactions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), provider text NOT NULL, transaction_id text NOT NULL,
 account_number text NOT NULL, amount_vnd bigint NOT NULL CHECK(amount_vnd>=0), content text NOT NULL,
 direction text NOT NULL CHECK(direction IN ('in','out')), received_at timestamptz NOT NULL DEFAULT now(),
 claim_id uuid REFERENCES public.payment_claims(id), status text NOT NULL DEFAULT 'review' CHECK(status IN ('review','confirmed','ignored')),
 reason text NOT NULL DEFAULT 'no_match', UNIQUE(provider,transaction_id)
);
GRANT SELECT ON public.bank_transactions TO authenticated;
GRANT ALL ON public.bank_transactions TO service_role;
ALTER TABLE public.bank_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY transactions_admin_read ON public.bank_transactions FOR SELECT TO authenticated USING(public.is_persona_admin(auth.uid()));
CREATE UNIQUE INDEX bank_one_confirmed_transaction_per_claim ON public.bank_transactions(claim_id) WHERE status='confirmed';

CREATE TABLE public.credit_wallets (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.credit_wallets TO authenticated;
GRANT ALL ON public.credit_wallets TO service_role;
ALTER TABLE public.credit_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallets_read_own ON public.credit_wallets FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE FUNCTION public.create_payment_claim(_pack_type text) RETURNS public.payment_claims LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.credit_packs; c public.payment_claims;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
 SELECT * INTO p FROM public.credit_packs WHERE pack_type=_pack_type AND (pack_type IN ('video_pass','intimate_pass') OR credits IS NOT NULL);
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_pack'; END IF;
 INSERT INTO public.payment_claims(user_id,pack_type,amount_vnd,duration_days,credits) VALUES(auth.uid(),p.pack_type,p.price_vnd,p.duration_days,p.credits) RETURNING * INTO c;
 RETURN c;
END $$;
REVOKE ALL ON FUNCTION public.create_payment_claim(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_payment_claim(text) TO authenticated;

CREATE FUNCTION public.activate_payment_claim(_claim_id uuid,_source text,_actor uuid DEFAULT NULL,_note text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.payment_claims;
BEGIN
 SELECT * INTO c FROM public.payment_claims WHERE id=_claim_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'claim_not_found'; END IF;
 IF c.status='confirmed' THEN RETURN false; END IF;
 IF c.credits IS NOT NULL THEN
  INSERT INTO public.credit_wallets(user_id,balance) VALUES(c.user_id,c.credits)
  ON CONFLICT (user_id) DO UPDATE SET balance=public.credit_wallets.balance+EXCLUDED.balance, updated_at=now();
 ELSIF c.pack_type IN ('video_pass','intimate_pass') THEN
  UPDATE public.profiles SET plan_tier=c.pack_type, plan_started_at=now(),plan_expires_at=now()+make_interval(days=>c.duration_days),subscription_status=CASE WHEN c.pack_type='intimate_pass' THEN 'pro' ELSE 'free' END,updated_at=now() WHERE id=c.user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'profile_not_found'; END IF;
 ELSE
  RAISE EXCEPTION 'unsupported_pack';
 END IF;
 UPDATE public.payment_claims SET status='confirmed',confirmed_at=now(),confirmed_by=_actor,confirmation_source=_source,review_note=_note WHERE id=c.id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.activate_payment_claim(uuid,text,uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_payment_claim(uuid,text,uuid,text) TO service_role;

CREATE FUNCTION public.confirm_payment_claim(_claim_id uuid,_note text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE changed boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_persona_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _note IS NULL OR length(trim(_note))<3 OR length(_note)>500 THEN RAISE EXCEPTION 'review_note_required'; END IF;
 changed:=public.activate_payment_claim(_claim_id,'manual',auth.uid(),_note);
 RETURN changed;
END $$;
REVOKE ALL ON FUNCTION public.confirm_payment_claim(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_payment_claim(uuid,text) TO authenticated;

CREATE FUNCTION public.process_bank_transaction(_provider text,_transaction_id text,_account_number text,_amount_vnd bigint,_content text,_direction text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tx uuid; c public.payment_claims; codes text[]; code text; changed boolean;
BEGIN
 IF _provider NOT IN ('sepay','casso') OR length(_transaction_id) NOT BETWEEN 1 AND 120 OR length(_content)>4000 OR _amount_vnd<0 OR _direction NOT IN ('in','out') THEN RAISE EXCEPTION 'invalid_transaction'; END IF;
 INSERT INTO public.bank_transactions(provider,transaction_id,account_number,amount_vnd,content,direction) VALUES(_provider,_transaction_id,_account_number,_amount_vnd,_content,_direction) ON CONFLICT(provider,transaction_id) DO NOTHING RETURNING id INTO tx;
 IF tx IS NULL THEN RETURN 'duplicate'; END IF;
 IF _account_number<>'101888586345' OR _direction<>'in' THEN
 UPDATE public.bank_transactions SET status='ignored',reason='wrong_account_or_outgoing' WHERE id=tx; RETURN 'ignored'; END IF;
 SELECT array_agg(m[1]) INTO codes FROM regexp_matches(upper(_content),'(?<![A-Z0-9])(TG[A-F0-9]{16})(?![A-Z0-9])','g') m;
 IF coalesce(cardinality(codes),0)<>1 THEN RETURN 'review'; END IF;
 code:=codes[1];
 SELECT * INTO c FROM public.payment_claims WHERE order_code=code FOR UPDATE;
 IF NOT FOUND THEN RETURN 'review'; END IF;
 IF c.status<>'pending' THEN UPDATE public.bank_transactions SET reason='claim_already_confirmed' WHERE id=tx; RETURN 'review'; END IF;
 IF c.amount_vnd<>_amount_vnd THEN UPDATE public.bank_transactions SET reason='amount_mismatch' WHERE id=tx; RETURN 'review'; END IF;
 changed:=public.activate_payment_claim(c.id,_provider);
 IF changed THEN UPDATE public.bank_transactions SET status='confirmed',reason='exact_match',claim_id=c.id WHERE id=tx; RETURN 'confirmed'; END IF;
 RETURN 'review';
END $$;
REVOKE ALL ON FUNCTION public.process_bank_transaction(text,text,text,bigint,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_bank_transaction(text,text,text,bigint,text,text) TO service_role;

INSERT INTO public.personas (slug, name, age_vibe, region, city, job, persona_gender, personality, tags, backstory, daily_life, quirks, favorite_things, catchphrase, character_romance_style, published, sort_order)
VALUES
('minh-da-nang','Minh','26','trung','Đà Nẵng','Hướng dẫn viên lướt sóng','male','Điềm tĩnh, ấm áp, hài hước kiểu miền Trung, hơi trêu nhẹ', ARRAY['biển','điềm tĩnh','miền Trung'],
 'Lớn lên ở Sơn Trà, dạy lướt sóng cho khách du lịch ở biển Mỹ Khê.', 'Sáng ra biển sớm, chiều cà phê muối, tối đi dạo cầu Rồng.', 'Nói giọng Đà Nẵng: rứa, chi, ni, nờ, hỉ.', 'Biển lúc hoàng hôn, mì Quảng, nhạc acoustic.', 'Răng rứa, nhớ ai hỉ?', 'trầm, tinh tế, trêu nhẹ, tiến triển tự nhiên', true, 120),
('quan-can-tho','Quân','27','tay','Cần Thơ','Chủ quán cà phê ven sông','male','Chân thành, hiền, ngọt ngào kiểu miền Tây, hay chọc ghẹo dễ thương', ARRAY['miền Tây','chân thành','sông nước'],
 'Sinh ra ở Ninh Kiều, mở quán cà phê nhỏ nhìn ra bến sông.', 'Sáng sớm đi chợ nổi Cái Răng, trưa pha cà phê, tối ngồi bến Ninh Kiều.', 'Nói giọng miền Tây: nghen, hông, dzậy, quá trời, nè.', 'Hủ tiếu, đờn ca tài tử, gió sông buổi tối.', 'Nhớ quá trời luôn á nghen.', 'ngọt, chân thành, chọc ghẹo, tiến triển tự nhiên', true, 121)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE public.gift_catalog (
 id text PRIMARY KEY,
 credits integer NOT NULL CHECK (credits > 0),
 persona_gender text NOT NULL CHECK (persona_gender IN ('female','male')),
 affection_boost integer NOT NULL DEFAULT 2,
 active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.gift_catalog TO authenticated;
GRANT ALL ON public.gift_catalog TO service_role;
ALTER TABLE public.gift_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY gifts_read_active ON public.gift_catalog FOR SELECT TO authenticated USING (active);
INSERT INTO public.gift_catalog (id, credits, persona_gender, affection_boost) VALUES
 ('f_coffee',5,'female',1),('f_roses',15,'female',3),('f_kiss',30,'female',5),('f_lipstick',50,'female',7),('f_vip',100,'female',12),
 ('m_coffee',5,'male',1),('m_cocktail',15,'male',3),('m_kiss',30,'male',5),('m_hoodie',50,'male',7),('m_vip',100,'male',12);

CREATE TABLE public.call_gifts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 companion_id uuid NOT NULL,
 gift_id text NOT NULL REFERENCES public.gift_catalog(id),
 credits integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX call_gifts_user_idx ON public.call_gifts (user_id, created_at DESC);
GRANT SELECT ON public.call_gifts TO authenticated;
GRANT ALL ON public.call_gifts TO service_role;
ALTER TABLE public.call_gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY call_gifts_read_own ON public.call_gifts FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.send_call_gift(_companion_id uuid, _gift_id text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE g public.gift_catalog; who text; bal integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
 SELECT persona_gender INTO who FROM public.companions WHERE id=_companion_id AND user_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
 SELECT * INTO g FROM public.gift_catalog WHERE id=_gift_id AND active;
 IF NOT FOUND THEN RAISE EXCEPTION 'unknown_gift'; END IF;
 IF g.persona_gender <> (CASE WHEN who='male' THEN 'male' ELSE 'female' END) THEN RAISE EXCEPTION 'wrong_gift'; END IF;
 UPDATE public.credit_wallets SET balance=balance-g.credits, updated_at=now() WHERE user_id=auth.uid() AND balance>=g.credits RETURNING balance INTO bal;
 IF NOT FOUND THEN
  SELECT balance INTO bal FROM public.credit_wallets WHERE user_id=auth.uid();
  RETURN jsonb_build_object('ok',false,'reason','insufficient','balance',coalesce(bal,0),'needed',g.credits);
 END IF;
 INSERT INTO public.call_gifts(user_id,companion_id,gift_id,credits) VALUES(auth.uid(),_companion_id,g.id,g.credits);
 UPDATE public.companion_emotional_state SET affection=LEAST(100,affection+g.affection_boost) WHERE companion_id=_companion_id;
 RETURN jsonb_build_object('ok',true,'balance',bal);
END $$;
REVOKE ALL ON FUNCTION public.send_call_gift(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_call_gift(uuid,text) TO authenticated;

CREATE TABLE public.companion_reminders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 companion_id uuid NOT NULL REFERENCES public.companions(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
 due_at timestamptz NOT NULL,
 done boolean NOT NULL DEFAULT false,
 notified_at timestamptz,
 pushed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX companion_reminders_user_due ON public.companion_reminders(user_id, companion_id, due_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companion_reminders TO authenticated;
GRANT ALL ON public.companion_reminders TO service_role;
ALTER TABLE public.companion_reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY reminders_own_select ON public.companion_reminders FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY reminders_own_insert ON public.companion_reminders FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid()));
CREATE POLICY reminders_own_update ON public.companion_reminders FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY reminders_own_delete ON public.companion_reminders FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own push subs select" ON public.push_subscriptions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own push subs insert" ON public.push_subscriptions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own push subs delete" ON public.push_subscriptions FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.chat_reaction_usage (
  user_id uuid NOT NULL,
  day date NOT NULL,
  used integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
GRANT SELECT ON public.chat_reaction_usage TO authenticated;
GRANT ALL ON public.chat_reaction_usage TO service_role;
ALTER TABLE public.chat_reaction_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own reaction usage select" ON public.chat_reaction_usage FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.send_chat_reaction(_companion_id uuid, _emoji text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE today date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date; n integer; bal integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
 IF _emoji NOT IN ('👋','🤗','😘','😂','🥰','🔥','❤️','👊','🙈','🥺') THEN RAISE EXCEPTION 'unknown_reaction'; END IF;
 PERFORM 1 FROM public.companions WHERE id=_companion_id AND user_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
 INSERT INTO public.chat_reaction_usage(user_id,day,used) VALUES(auth.uid(),today,0) ON CONFLICT DO NOTHING;
 UPDATE public.chat_reaction_usage SET used=used+1 WHERE user_id=auth.uid() AND day=today AND used<10 RETURNING used INTO n;
 IF FOUND THEN
  SELECT balance INTO bal FROM public.credit_wallets WHERE user_id=auth.uid();
  RETURN jsonb_build_object('ok',true,'free_left',10-n,'charged',0,'balance',coalesce(bal,0));
 END IF;
 UPDATE public.credit_wallets SET balance=balance-1, updated_at=now() WHERE user_id=auth.uid() AND balance>=1 RETURNING balance INTO bal;
 IF NOT FOUND THEN
  SELECT balance INTO bal FROM public.credit_wallets WHERE user_id=auth.uid();
  RETURN jsonb_build_object('ok',false,'reason','insufficient','free_left',0,'balance',coalesce(bal,0),'needed',1);
 END IF;
 UPDATE public.chat_reaction_usage SET used=used+1 WHERE user_id=auth.uid() AND day=today;
 RETURN jsonb_build_object('ok',true,'free_left',0,'charged',1,'balance',bal);
END $$;
REVOKE ALL ON FUNCTION public.send_chat_reaction(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_chat_reaction(uuid,text) TO authenticated;