# TánGPT
- [x] Replace the homepage single-video picker with all six confirmed personas looping together; autoplay, pause/resume, call destinations and layout verified at 1280px, 503px and 390px.
- [x] Upload the six new video clips and three photos as CDN assets without replacing existing persona media.
- [x] Assign confirmed clip 201 to Minh and include his video in the homepage selection, profile introduction and new companion media.
- [ ] Assign remaining uploaded clips 199, 204, 205, 206 and 207 — waiting for the user's one-by-one clip assignments; all six currently confirmed video personas are already in the homepage grid.
- [x] Add Hải My (Nha Trang) and Gia Hân (Sài Gòn), attach all uploaded media, and show both plus Mai on the homepage and video showcase; all four clips played, portraits loaded, three signed-in profiles opened chats; mobile/desktop overflow checks and three catalog tests passed.
- [x] Align every Drama evidence/chaos path with named scenario facts; all 16 scenarios, both languages and every ending covered by tests; signed-in live generation and friend view checked.
- [x] Drama reading update: host/friend scroll positions preserved with a jump-to-latest action; automatic crashers and related endings removed; narration follows current replies and scenario stakes. Full birthday room ending and poster download verified as a temporary test user, mobile/desktop checked, 34 tests passed.
- [x] Drama Room: priority user interruptions, named typing, roomier messages, and scenario-connected gossip reactions; verified with a temporary signed-in user at 503×563 and desktop, with 38 tests passing.
- [x] Video calls: gesture panel (anti-repeat timing), outfit/scene presets, instant interrupt button; Live rooms with comments, cheers, gift-first batched host replies and injection filter (live room verified signed-in)
- [ ] Verify gestures/outfits/interrupt in a real published video call — preview cannot open the call relay; visual outfit/scene change depends on Vidu accepting reference switching for this session type
- [x] Companion chat now runs Gemini 3.5 Flash directly on the saved Google key (verified in the preview chat; 3.1 Pro stays selectable and falls back to Lovable AI while Google returns quota errors).
- [ ] Integrate official SePay Gateway checkout and authenticated IPN, exact-price checks, atomic fulfillment ledger and admin notification review; deploy for the user's first real-money purchase — merchant credentials are not currently saved.
- [x] Handle disabled bank-webhook requests as explicit unavailable-endpoint responses instead of application-outage errors; keep all payment processing disabled until configured.
- [x] Add bank payment claims, shared locked manual/webhook confirmation, transaction review and checkout order codes; checkout verified signed-in, 9 unit tests pass, privileged-function access test passes.
- [ ] Verify payment activation/replays and admin confirmation end to end — available test connection cannot execute service-only payment functions; current browser account lacks admin access; provider test delivery is not configured.
- [ ] Enable live automatic bank confirmation — waiting for chosen Casso/SePay provider, webhook credential and provider test delivery.
- [x] Add Gemini 3.1 Pro Preview through Lovable AI with unchanged prompts and one JSON repair; five tests pass; publish requested; public site responds HTTP 200; isolated continuous five-message comparisons completed for both models
- [ ] Verify the published admin selector and run both comparisons through saved chat — current managed testing session is not a persona admin; no access escalation performed
- [x] Add full-personality call context, native opening after media subscription, silence check-ins at 18s then 65s with two-attempt cap; timing/personality tests and authenticated preview guard checked
- [ ] Verify audible opening and 20+ second silent real call after publishing — local preview lacks signaling upgrades; playback completion is estimated from transcription, not a confirmed RTC audio-ended event
- [x] Diagnose prior preview test's 1006: local application upgrade never reaches proxy; fresh published relay acknowledged type 1/2 successfully, received type 10, stayed open 18 seconds then diagnostic close 1000; direct Vidu also succeeded. Added preview capability guard and safe lifecycle/frame logging; tests pass.
- [ ] Verify longer deployed/browser call with new proxy diagnostics — new logging is not published; 18-second signaling test does not prove full RTC/media or long-duration stability
- [x] Restrict voice/image configuration to server access and persona media to signed-in users; refactor client callers; six access tests pass and actual Storage/Data API behavior verified
- [ ] Complete security-flow verification — no pool images/journal entries available, voice feature disabled, current session lacks admin rights; real call created session but signaling failed (1006); scan still flags intended shared authenticated media, not ignored
- [x] Refine the landing diary into a photo-free glass preview; check English/Vietnamese and share persona media/editor links
- [x] Kích hoạt đăng nhập và nền dữ liệu
- [x] Dựng hệ thiết kế và chuyển vùng miền
- [x] Dựng trang giới thiệu và đăng nhập
- [x] Dựng onboarding và bốn mục ứng dụng
- [x] Dựng khung đầu trang hội thoại
- [x] Kiểm tra điện thoại, máy tính và các tương tác
- [x] Đưa chọn vùng xuống dưới tiêu đề và ghim hành động chính trên mọi luồng chọn
- [x] Gỡ toàn bộ giao diện và đường truy cập giọng nói/cuộc gọi, giữ mã nền ở trạng thái lưu trữ
- [x] Lưu lựa chọn kết nối ngay khi chạm và cập nhật bộ lọc tức thì
- [x] Hiện đồng thời danh sách trò chuyện và nhân vật mới chưa bắt đầu
- [x] Nâng cấp hội thoại đồng hành trưởng thành với cường độ lãng mạn động và phong cách riêng
- [x] Chuyển trải nghiệm hiển thị sang companion-only, lưu trữ bộ gợi ý sau cờ tính năng
- [x] Cập nhật nội dung trang giới thiệu và thêm nhịp cảm xúc giữa trang

## Rizz suggestion engine
- [x] Migration: profiles.ui_language/reply_language, companions.city/chat_language
- [x] Secure server-side "rizz" generator (Claude, daily free limit, cleanup, history save)
- [x] Gợi ý page uses real generator only; paywall on limit, toast on errors
- [x] Uses built-in Lovable AI (no external key needed)
- [x] Publish bilingual Terms and Privacy drafts with lawyer-review notices
- [x] Require legal consent before account signup
- [x] Add legal links across landing and app screens
- [x] Add confirmed permanent account and data deletion
- [x] Weekly companion journal (table, job, Journal screen) — sample blocked by AI credits

## Intimate
- [x] /intimate page: blurred teaser cards, three "what changes" points, larger membership card
- [x] Diary card: autoplay, 4 sample entries (2 female, 2 male) with large character photos
- [ ] Build Intimate chat mode (unlimited messages, secret photos, long-term memory) — waits on Intimate being published live

## Vidu S2 video call
- [x] Fix uncropped call video and selected-language call text; verify mobile/desktop and request redeployment
- [ ] Confirm deployment completion — publish requested; automated live-site check returned HTTP 403
- [x] Retrieve today's test call billing: 103 seconds, 155 Vidu credits; effective 90.291262 credits/minute (tariff and cash conversion unverified)
- [x] Verify WS auth: rtc.token rejected (403); API key required in WS header; session dies ~20s after WS closes (client_reconnect_timeout) → server-side WS proxy is mandatory
- [x] Migration: companions.vidu_avatar_image_url + video_call_enabled; personas.vidu_avatar_image_url (applied 0020)
- [x] Server fn: startVideoCall / recordVideoCallMinute / endVideoCall (persona prompt reuse, signed avatar URL, free-minutes gate, summary save) (persona prompt reuse, safety rules, Global api.vidu.com), return only RTC join params
- [ ] Server fn: end call — query billed_seconds/credits_cost, record usage, save summary to companion_messages
- [ ] Admin persona edit: video-call avatar portrait field
- [ ] Client call screen: AliRTC dynamic load, mic(+camera if required), AI badge, mute/end/switch-to-text, NOT_READY retry, error fallback "Nhắn tin thay vì gọi"
- [ ] Credits: VIDEO_CREDIT_COST_PER_MINUTE placeholder, balance check, graceful mid-call end
- [ ] Report Vidu real per-minute cost after test call

## Security acceptance
- [ ] Document-accept STORAGE_EXPOSURE persona-media finding via approval card, then final scan and report (in progress, waiting on user approval card)

## Persona evaluation
- [ ] Run full 3-model x 5-scenario evaluation for Linh/Vy/Ngọc/Mai via runEvaluation; report per-persona score breakdown (in progress, background runner)

## Calls v2
- [x] Call portraits for Vy, Minh, Quân
- [x] Prepaid gift wallet: QR top-up of credits (admin/webhook confirm), gifts deduct from balance; gender gift catalog (kisses, no bear/Zippo), affection boost
- [x] Full-screen TikTok-style gift animation + spoken reaction cue
- [x] Vidy-style call screen (HUD, quick topic chips, gift tray)
- [x] Per-character expressive voice/delivery tuning
- [x] Top up via QR during a call without hanging up

## Chat polish (Nov 21)
- [x] Bronze gradient suggestion pill
- [x] Photo shimmer while being read + reply progress bar
- [x] Real photo test in Linh's chat: reply ~5–6s (was 10–32s today)
- [x] Fix chat turns not being saved (missing "via" on reply rows)
- [x] Linh (Hà Nội) and Hoàng (Sài Gòn) voice notes with their own regional voices; all characters mapped
- [ ] Hoàng voice note heard in-app — no Hoàng chat on this account to test; voice mapping covered by tests
- [ ] Central-accent (Huế/Đà Nẵng) voices — provider has none yet

- [x] Realism: life status, proactive check-ins, relationship levels
- [x] Clarify user location vs character city

- [x] Remove partner-caught Drama mode; share named scenario facts; constrain evidence twists; distinguish the yellow new-message pill. Verified Linh/Vy bar confrontation and confession, scroll preservation and jump-to-latest at 503×563; full scenario catalog covered by role tests, not every AI conversation.
