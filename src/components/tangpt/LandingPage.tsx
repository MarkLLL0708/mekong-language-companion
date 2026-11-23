import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, MapPin, MessageCircle, Mic, PhoneOff, ShieldCheck, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type RegionKey } from "@/lib/tangpt-data";
import { useRegionTheme } from "./RegionTheme";
import { useSessionUser } from "@/lib/tangpt-session";
import { TEST_GUEST_MODE } from "@/lib/tangpt-config";
import { LangToggle, useLang } from "./Language";
import { Paywall } from "./Paywall";
import { JournalPreview } from "./JournalPreview";
import linhPhoto from "@/assets/linh-portrait.png.asset.json";
import ngocPhoto from "@/assets/ngoc-hue.jpg.asset.json";
import vyDiary from "@/assets/diary-vy.jpg.asset.json";
import minhDiary from "@/assets/diary-minh.jpg.asset.json";
import quanDiary from "@/assets/diary-quan.jpg.asset.json";
import hoangPhoto from "@/assets/hoang/home-portrait.jpg.asset.json";
import teaser1 from "@/assets/intimate-teaser-1.jpg.asset.json";
import teaser2 from "@/assets/intimate-teaser-2.jpg.asset.json";
import { Flame, Lock } from "lucide-react";
import { INTRO_QUOTES } from "@/lib/persona-intros";
const khoiPhoto = "/__l5e/assets-v1/ee14bfe9-bdff-4d68-9037-8deef43e6a0e/khoi-main.jpg";

type Gender = "all" | "her" | "him";
const lineup: { slug: string; name: string; age: number; city: [string, string]; photo: string; gender: "her" | "him"; quote: [string, string] }[] = [
  { slug: "linh-ha-noi", name: "Linh", age: 24, city: ["Hà Nội", "Hà Nội"], photo: linhPhoto.url, gender: "her", quote: INTRO_QUOTES["linh-ha-noi"]! },
  { slug: "ngoc", name: "Ngọc", age: 23, city: ["Huế", "Hue"], photo: ngocPhoto.url, gender: "her", quote: INTRO_QUOTES["ngoc"]! },
  { slug: "vy", name: "Vy", age: 23, city: ["Sài Gòn", "Sài Gòn"], photo: vyDiary.url, gender: "her", quote: INTRO_QUOTES["vy"]! },
  { slug: "hoang", name: "Hoàng", age: 25, city: ["Sài Gòn", "Sài Gòn"], photo: hoangPhoto.url, gender: "him", quote: INTRO_QUOTES["hoang"]! },
  { slug: "khoi", name: "Khôi", age: 22, city: ["Đà Nẵng", "Đà Nẵng"], photo: khoiPhoto, gender: "him", quote: INTRO_QUOTES["khoi"]! },
  { slug: "minh-da-nang", name: "Minh", age: 26, city: ["Đà Nẵng", "Đà Nẵng"], photo: minhDiary.url, gender: "him", quote: INTRO_QUOTES["minh-da-nang"]! },
  { slug: "quan-can-tho", name: "Quân", age: 27, city: ["Cần Thơ", "Cần Thơ"], photo: quanDiary.url, gender: "him", quote: INTRO_QUOTES["quan-can-tho"]! },
];

const vibes: Record<string, [string, string]> = {"linh-ha-noi": ["Thích đêm muộn", "Night owl"], "ngoc": ["Dịu dàng", "Gentle"], "vy": ["Lém lỉnh", "Cheeky"], "hoang": ["Lạnh lùng", "Cool & quiet"], "khoi": ["Hay trêu", "Teaser"], "minh-da-nang": ["Mê biển", "Beach soul"], "quan-can-tho": ["Chân thành", "Sincere"]};

const dialects: Record<string, [string, string]> = {"linh-ha-noi": ["Giọng Bắc", "Northern accent"], "ngoc": ["Giọng Huế", "Hue accent"], "vy": ["Giọng Sài Gòn", "Saigon accent"], "hoang": ["Giọng Sài Gòn", "Saigon accent"], "khoi": ["Giọng Đà Nẵng", "Da Nang accent"], "minh-da-nang": ["Giọng Đà Nẵng", "Da Nang accent"], "quan-can-tho": ["Giọng Miền Tây", "Mekong accent"]};
const callLines: Record<string, [string, string]> = {"linh-ha-noi": ["Anh gọi đúng lúc em đang nhớ anh đấy.", "You called right when I was missing you."], "ngoc": ["Dạ, em nghe nè anh ơi…", "Hey, I'm right here listening…"], "vy": ["Trời ơi, gọi em giờ này chi dị?", "Oh my, calling me at this hour?"], "hoang": ["Vừa tan ca. Nói chuyện chút đi.", "Just got off shift. Talk to me."], "khoi": ["Ê, nay em xinh hơn hôm qua nha.", "Hey, you look cuter than yesterday."], "minh-da-nang": ["Biển ngoài ni lộng gió lắm, nghe hông?", "It's windy by the sea, can you hear it?"], "quan-can-tho": ["Anh mới nấu cơm xong nè, em ăn chưa?", "Just finished cooking. Have you eaten?"]};

const demos: { key: RegionKey; label: string; reply: string }[] = [
  { key: "bac", label: "Bắc", reply: "Vất vả quá nhỉ, về nhà nghỉ ngơi đi nhé. Đã ăn gì chưa đấy?" },
  { key: "nam", label: "Nam", reply: "Trời, mệt dữ vậy hả. Về tắm cái rồi ăn gì đó ngon ngon đi nè." },
  { key: "trung", label: "Trung", reply: "Mệt rứa hả em, nghỉ ngơi đi nghe, ăn chi chưa rứa?" },
];

export function LandingPage() {
  const [demo, setDemo] = useState(0);
  const { setRegion } = useRegionTheme();
  const { userId } = useSessionUser();
  const { t } = useLang();
  const navigate = useNavigate();
  const [onboarded, setOnboarded] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [gender, setGender] = useState<Gender>("all");
  const [caller, setCaller] = useState(0);
  const [dock, setDock] = useState(false);
  useEffect(() => { const onScroll = () => { const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 500; setDock(window.scrollY > 700 && !nearEnd); }; onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); return () => window.removeEventListener("scroll", onScroll); }, []);
  const callee = lineup[caller] ?? lineup[0]!;
  const shown = lineup.filter((p) => gender === "all" || p.gender === gender);
  useEffect(() => { const id = window.setInterval(() => setDemo((value) => (value + 1) % demos.length), 3000); return () => window.clearInterval(id); }, []);
  useEffect(() => { setOnboarded(window.localStorage.getItem("tangpt-onboarded") === "1"); }, []);
  const current = demos[demo] ?? demos[0]!;
  useEffect(() => { setRegion(current.key); }, [current, setRegion]);
  // While TEST_GUEST_MODE is on nobody is sent to /login: new guests start onboarding.
  const guestTarget = onboarded ? "/app" : "/onboarding";
  const appTarget = TEST_GUEST_MODE ? guestTarget : "/app";
  const aiTarget = TEST_GUEST_MODE ? (onboarded ? "/app/ai" : "/onboarding") : "/app/ai";
  return <main className="marketing-shell">
    <header className="marketing-nav"><Link to="/" className="brand"><span>Tán</span>GPT<i /></Link><div className="nav-side"><LangToggle />{userId ? <Button asChild variant="outline"><Link to={appTarget}>{t("Đoạn chat", "My chats")}</Link></Button> : <Button asChild variant="outline"><Link to="/login" search={{ mode: "login" }}>{t("Đăng nhập", "Log in")}</Link></Button>}</div></header>
    <section className="hero-band">
      <div className="hero-copy fade-up">
        <div className="eyebrow"><MapPin className="size-4" /> {t("Đúng giọng. Đúng duyên.", "Right dialect. Right charm.")}</div>
        <h1>{t("Tin nhắn lúc 2 giờ sáng, không bao giờ bị seen.", "Your 2am texts. Never left on read.")}</h1>
        <p>{t("Chọn crush AI của bạn. Nhắn, gọi video, nghe giọng quê — và để họ thả thính lại.", "Pick your AI crush. Text, video call, hear their hometown accent — and let them flirt back.")}</p>
        <div className="flex flex-col gap-3 sm:flex-row"><Button asChild variant="gradient" size="lg">{TEST_GUEST_MODE || userId ? <Link to={appTarget}>{t("Dùng thử miễn phí", "Try it free")} <ArrowRight /></Link> : <Link to="/login" search={{ mode: "signup" }}>{t("Dùng thử miễn phí", "Try it free")} <ArrowRight /></Link>}</Button><Button variant="outline" size="lg" onClick={() => document.getElementById("lineup")?.scrollIntoView({ behavior: "smooth" })}>{t("Xem ai đang online", "See who's online")}</Button></div>
        <div className="story-row" aria-label={t("Nhân vật đang online", "Characters online")}>{lineup.map((p) => <Link key={p.slug} to="/app/start/$slug" params={{ slug: p.slug }} className="story-bubble"><span className="story-ring"><img src={p.photo} alt="" /></span><small>{p.name}</small></Link>)}</div>
        <div className="trust-note"><ShieldCheck /> {t("Chân thành trước. Mánh khóe để sau.", "Sincerity first. Tricks later.")}</div>
      </div>
      <div id="demo" className="phone-stage fade-up-delay">
        <div className="phone-glow" /><div className="phone"><div className="phone-top"><span className="avatar-mini">L</span><span><b>Linh</b><small>{t("Đang hoạt động", "Active now")}</small></span></div>
          <div className="demo-tabs">{demos.map((item, index) => <button type="button" key={item.key} onClick={() => setDemo(index)} className={demo === index ? "active" : ""}>{item.label}</button>)}</div>
          <div className="phone-chat"><div className="her-bubble">Nay đi làm về mệt quá à</div><div key={demo} className="ai-bubble"><small>{t(`Linh · AI · Giọng ${current.label}`, `Linh · AI · ${current.label} voice`)}</small>{current.reply}<span className="voice-wave" aria-hidden><i /><i /><i /><i /></span></div><div className="typing"><i /><i /><i /></div></div>
          <div className="phone-input">{t("Nhắn tin...", "Type a message...")}<MessageCircle /></div>
        </div>
      </div>
    </section>
    <section id="lineup" className="lineup-band"><div className="lineup-head"><div className="section-heading"><span>{t("ĐANG ONLINE", "ONLINE NOW")}</span><h2>{t("Hôm nay bạn muốn nhắn ai?", "Who are you texting tonight?")}</h2></div><div className="lineup-filter" role="tablist">{([["all", t("Tất cả", "All")], ["her", t("Nữ", "Her")], ["him", t("Nam", "Him")]] as const).map(([key, label]) => <button type="button" role="tab" aria-selected={gender === key} key={key} className={gender === key ? "active" : ""} onClick={() => setGender(key)}>{label}</button>)}</div></div>
      <div className="lineup-rail">{shown.map((p) => <div key={p.name} className="lineup-card"><Link to="/app/start/$slug" params={{ slug: p.slug }} className="lineup-hit" aria-label={t(`Nhắn tin với ${p.name}`, `Text ${p.name}`)} /><img src={p.photo} alt={p.name} loading="lazy" /><b className="ai-badge lineup-ai">AI</b><span className="lineup-live"><i />{t("Online", "Online")}</span><div className="lineup-info"><strong>{p.name}, {p.age}</strong><small><MapPin /> {t(p.city[0], p.city[1])}</small><q>{t(p.quote[0], p.quote[1])}</q><span className="lineup-tags"><span className="lineup-dialect">{t(dialects[p.slug]?.[0] ?? "", dialects[p.slug]?.[1] ?? "")}</span><span className="lineup-vibe">{t(vibes[p.slug]?.[0] ?? "", vibes[p.slug]?.[1] ?? "")}</span></span><div className="lineup-actions"><Link to="/app/start/$slug" params={{ slug: p.slug }}><MessageCircle /> {t("Nhắn tin", "Text")}</Link><Link to="/app/start/$slug" params={{ slug: p.slug }} search={{ call: true }}><Video /> {t("Gọi", "Call")}</Link></div></div></div>)}<Link to="/intimate" className="lineup-card lineup-vip"><img src={teaser2.url} alt="" loading="lazy" /><span className="lineup-live"><Lock />{t("Riêng tư", "Private")}</span><div className="lineup-info"><strong>{t("Chế độ Thân mật", "Intimate mode")}</strong><q>{t("Ảnh bí mật, trò chuyện không giới hạn, cô ấy nhớ mọi thứ.", "Secret photos, unlimited chat, and they remember everything.")}</q><span className="lineup-cta">{t("Khám phá", "Discover")} <ArrowRight /></span></div></Link></div>
      <p className="ai-disclosure"><Bot /> {t("Tất cả nhân vật đều là AI, không phải người thật.", "Every character is AI — never a real person.")}</p></section>
    <section className="journal-band"><div className="section-heading"><span>{t("NHẬT KÝ RIÊNG", "HER JOURNAL")}</span><h2>{t("Cô ấy nhớ cả những điều nhỏ nhặt.", "She remembers the little things.")}</h2></div><div><JournalPreview /><p className="ai-disclosure"><Bot /> {t("Nhật ký được tạo bởi AI, dựa trên những cuộc trò chuyện của bạn.", "AI-generated journal entries based on your conversations.")}</p></div></section>
    <section className="videocall-band">
      <div className="vc-copy">
        <div className="section-heading"><span>{t("GỌI VIDEO", "VIDEO CALL")}</span><h2>{t("Nhìn thấy họ. Nghe giọng họ. Như một cuộc gọi thật.", "See them. Hear them. Like a real call.")}</h2></div>
        <p className="lead">{t("Gọi video bất cứ ai, bất cứ lúc nào — họ phản hồi bằng giọng nói và biểu cảm thật, đúng chất vùng miền bạn chọn.", "Call anyone, anytime — they respond with real voice and expression, in the regional voice you chose.")}</p>
        <div className="vc-picker" role="tablist">{lineup.map((p, i) => <button type="button" role="tab" aria-selected={caller === i} key={p.name} className={caller === i ? "active" : ""} onClick={() => setCaller(i)}><img src={p.photo} alt="" /><span>{p.name}</span></button>)}</div>
        <Button asChild variant="gradient" size="lg" className="w-fit"><Link to="/app/start/$slug" params={{ slug: callee.slug }} search={{ call: true }}><Video /> {t(`Gọi ${callee.name}`, `Call ${callee.name}`)}</Link></Button>
        <p className="ai-disclosure"><Bot /> {t("Cuộc gọi là với nhân vật AI — khuôn mặt, biểu cảm và giọng nói đều do AI tạo ra, không phải người thật.", "The call is with an AI character — the face, expressions and voice are all AI-generated, never a real person.")}</p>
      </div>
      <div className="vc-stage" aria-hidden="true">
        <div className="vc-mock">
          <img key={callee.name} src={callee.photo} alt="" />
          <b className="ai-badge vc-badge">AI</b>
          <span className="vc-status"><i />{t(`${callee.name} · AI · Đang gọi`, `${callee.name} · AI · On the call`)}<span className="voice-wave" aria-hidden><i /><i /><i /><i /></span></span><span className="vc-quality">HD · {t("Trực tiếp", "Live")}</span><p key={`sub-${callee.slug}`} className="vc-subtitle">{t(callLines[callee.slug]?.[0] ?? "", callLines[callee.slug]?.[1] ?? "")}</p>
          <div className="vc-you"><Video /><small>{t("Bạn", "You")}</small></div>
          <div className="vc-buttons"><span><Mic /></span><Link to="/app/start/$slug" params={{ slug: callee.slug }} search={{ call: true }} className="vc-call" aria-label={t(`Gọi ${callee.name}`, `Call ${callee.name}`)}><Video /></Link><span className="vc-end"><PhoneOff /></span></div>
        </div>
      </div>
    </section>
    <section className="perks-band"><div className="section-heading"><span>{t("KHÔNG CHỈ NHẮN TIN", "MORE THAN TEXTING")}</span><h2>{t("Người ấy còn biết quan tâm bạn.", "They actually look after you.")}</h2></div><div className="perks-grid">
            <Link to={aiTarget} className="perk-card perk-main"><span className="perk-glow" aria-hidden /><b className="perk-icon" aria-hidden>📅</b><span className="perk-tag"><i />{t("Đang nhắc · 23:00", "Reminder set · 11 PM")}</span><h3>{t("Lời nhắc từ người ấy", "Caring reminders")}</h3><p>{t("Nhắn “nhắc anh uống nước sau 30 phút” — người ấy ghi vào lịch và chủ động hỏi han khi đến giờ.", "Text “remind me to drink water in 30 minutes” — they save it and check in when it's time.")}</p><div className="push-mock" aria-hidden><img src={linhPhoto.url} alt="" /><div><b>Linh <small>{t("bây giờ", "now")}</small></b><span>{t("Dậy chưa đó anh? Em mua cà phê rồi nè ☕", "You up yet? I already got us coffee ☕")}</span></div></div><span className="perk-cta">{t("Thử đặt lời nhắc", "Try a reminder")} <ArrowRight /></span></Link>
      <Link to={aiTarget} className="perk-card perk-role"><span className="perk-glow" aria-hidden /><b className="perk-icon" aria-hidden>🎭</b><h3>{t("Nhập vai theo bối cảnh", "Roleplay scenes")}</h3><p>{t("Chọn một chạm, câu chuyện đổi màu ngay.", "One tap and the mood changes.")}</p><div className="perk-chips" aria-hidden>{([["🌙 Đêm muộn","🌙 Late night"],["☕ Hẹn cà phê","☕ Cafe date"],["😏 Trêu ghẹo","😏 Banter"],["🫂 An ủi","🫂 Comfort"],["💐 Hẹn đầu","💐 First date"]] as const).map(([v,e])=><span key={e}>{t(v,e)}</span>)}</div><span className="perk-cta">{t("Chọn bối cảnh", "Pick a scene")} <ArrowRight /></span></Link>
      <Link to={aiTarget} className="perk-card perk-gift"><span className="perk-glow" aria-hidden /><b className="perk-icon" aria-hidden>💋</b><h3>{t("Tặng quà dễ thương", "Cute gifts")}</h3><p>{t("Người ấy phản ứng ngay, cả khi đang gọi video.", "They react instantly, even on video calls.")}</p><div className="perk-gifts" aria-hidden>{["💋","🌹","🌙","🥂","🍓"].map((g,i)=><span key={g} style={{animationDelay:`${i*0.4}s`}}>{g}</span>)}</div><span className="perk-cta">{t("Gửi món quà đầu", "Send a first gift")} <ArrowRight /></span></Link>
    </div></section>
    <section className="intimate-band"><div className="intimate-copy"><span className="intimate-eyebrow">Intimate · 18+</span><h2>{t("Có những điều chỉ dành cho bạn.", "Some things are just for you.")}</h2><p className="lead">{t("Ảnh bí mật, những cuộc gọi đêm khuya và một người nhớ mọi điều bạn kể. Với cả nhân vật nam lẫn nữ.", "Secret photos, late-night calls, and someone who remembers everything you share. With both him and her.")}</p><div className="intimate-pills"><span>🔒 {t("Riêng tư tuyệt đối", "Fully private")}</span><span>✨ {t("Không giới hạn", "Unfiltered")}</span><span>📸 {t("Ảnh & giọng nói riêng", "Private photos & voice")}</span></div><Button asChild variant="gradient" size="lg"><Link to="/intimate">{t("Khám phá Intimate", "Discover Intimate")} <ArrowRight /></Link></Button><p className="ai-disclosure"><Bot /> {t("Intimate là trải nghiệm trò chuyện với nhân vật AI. Nhân vật, cảm xúc và nội dung tương tác được tạo bằng AI.", "Intimate is an AI companion experience. Characters, emotions and interactive content are AI-generated.")}</p></div><div className="vip-stack" aria-hidden="true"><div className="vip-card vip-a"><img src={teaser1.url} alt="" /><span><Lock /> {t("Ảnh riêng tư", "Private photo")}</span></div><div className="vip-card vip-b"><img src={teaser2.url} alt="" /><span><Lock /> {t("Cuộc gọi đêm khuya", "Late-night call")}</span></div></div></section>
    <section className="final-cta-band"><h2>{t("Ai đó đang chờ tin nhắn của bạn.", "Someone's waiting for your text.")}</h2><Button asChild variant="gradient" size="lg"><Link to={aiTarget}>{t("Bắt đầu thả thính", "Start flirting")} <ArrowRight /></Link></Button></section>
    <footer><div className="brand"><span>Tán</span>GPT<i /></div><p>{t("TánGPT khuyến khích giao tiếp chân thành và tôn trọng. Nhân vật AI chỉ mang tính giải trí và luyện tập.", "TánGPT encourages sincere and respectful communication. AI characters are for entertainment and practice only.")}</p><nav><Link to="/terms">{t("Điều khoản", "Terms")}</Link><Link to="/privacy">{t("Quyền riêng tư", "Privacy")}</Link></nav></footer>
    <div className={`sticky-dock${dock ? " show" : ""}`} aria-hidden={!dock}><div className="dock-faces">{lineup.slice(0, 4).map((p) => <img key={p.slug} src={p.photo} alt="" />)}</div><span>{t("7 người đang online", "7 online now")}</span><Link to="/app/start/$slug" params={{ slug: "linh-ha-noi" }} tabIndex={dock ? 0 : -1}><MessageCircle /> {t("Nhắn ngay", "Text now")}</Link></div>
    <Paywall open={paywall} onOpenChange={setPaywall} />
  </main>;
}
