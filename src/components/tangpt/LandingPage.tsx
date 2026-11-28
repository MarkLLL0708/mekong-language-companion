import { useEffect, useRef, useState } from "react";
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
import { ADDED_FEATURED_PERSONAS, personaIntroVideo } from "@/lib/featured-personas";
import khoiAsset from "@/assets/personas/khoi-khoi-main.jpg.asset.json";
const khoiPhoto = khoiAsset.url;

type Gender = "all" | "her" | "him";
const lineup: { slug: string; name: string; age: number; city: [string, string]; photo: string; video?: string; gender: "her" | "him"; quote: [string, string] }[] = [
  { slug: "linh-ha-noi", name: "Linh", age: 24, city: ["Hà Nội", "Hà Nội"], photo: linhPhoto.url, gender: "her", quote: INTRO_QUOTES["linh-ha-noi"] ?? ["", ""] },
  { slug: "ngoc", name: "Ngọc", age: 23, city: ["Huế", "Hue"], photo: ngocPhoto.url, gender: "her", quote: INTRO_QUOTES["ngoc"] ?? ["", ""] },
  { slug: "vy", name: "Vy", age: 23, city: ["Sài Gòn", "Sài Gòn"], photo: vyDiary.url, gender: "her", quote: INTRO_QUOTES["vy"] ?? ["", ""] },
  { slug: "hoang", name: "Hoàng", age: 25, city: ["Sài Gòn", "Sài Gòn"], photo: hoangPhoto.url, gender: "him", quote: INTRO_QUOTES["hoang"] ?? ["", ""] },
  { slug: "khoi", name: "Khôi", age: 22, city: ["Đà Nẵng", "Đà Nẵng"], photo: khoiPhoto, gender: "him", quote: INTRO_QUOTES["khoi"] ?? ["", ""] },
  { slug: "minh-da-nang", name: "Minh", age: 26, city: ["Đà Nẵng", "Đà Nẵng"], photo: minhDiary.url, video: personaIntroVideo("minh-da-nang"), gender: "him", quote: INTRO_QUOTES["minh-da-nang"] ?? ["", ""] },
  { slug: "quan-can-tho", name: "Quân", age: 27, city: ["Cần Thơ", "Cần Thơ"], photo: quanDiary.url, gender: "him", quote: INTRO_QUOTES["quan-can-tho"] ?? ["", ""] },
  ...ADDED_FEATURED_PERSONAS.map((p) => ({ ...p, city: [p.city[0], p.city[1]] as [string, string], quote: [p.quote[0], p.quote[1]] as [string, string] })),
];

const vibes: Record<string, [string, string]> = {"linh-ha-noi": ["Thích đêm muộn", "Night owl"], "ngoc": ["Dịu dàng", "Gentle"], "vy": ["Lém lỉnh", "Cheeky"], "hoang": ["Lạnh lùng", "Cool & quiet"], "khoi": ["Hay trêu", "Teaser"], "minh-da-nang": ["Mê biển", "Beach soul"], "quan-can-tho": ["Chân thành", "Sincere"]};

const dialects: Record<string, [string, string]> = {"linh-ha-noi": ["Giọng Bắc", "Northern accent"], "ngoc": ["Giọng Huế", "Hue accent"], "vy": ["Giọng Sài Gòn", "Saigon accent"], "hoang": ["Giọng Sài Gòn", "Saigon accent"], "khoi": ["Giọng Đà Nẵng", "Da Nang accent"], "minh-da-nang": ["Giọng Đà Nẵng", "Da Nang accent"], "quan-can-tho": ["Giọng Miền Tây", "Mekong accent"]};
const callLines: Record<string, [string, string]> = {"linh-ha-noi": ["Anh gọi đúng lúc em đang nhớ anh đấy.", "You called right when I was missing you."], "ngoc": ["Dạ, em nghe nè anh ơi…", "Hey, I'm right here listening…"], "vy": ["Trời ơi, gọi em giờ này chi dị?", "Oh my, calling me at this hour?"], "hoang": ["Vừa tan ca. Nói chuyện chút đi.", "Just got off shift. Talk to me."], "khoi": ["Ê, nay em xinh hơn hôm qua nha.", "Hey, you look cuter than yesterday."], "minh-da-nang": ["Biển ngoài ni lộng gió lắm, nghe hông?", "It's windy by the sea, can you hear it?"], "quan-can-tho": ["Anh mới nấu cơm xong nè, em ăn chưa?", "Just finished cooking. Have you eaten?"]};

for (const p of ADDED_FEATURED_PERSONAS) {
  vibes[p.slug] = [p.vibe[0], p.vibe[1]];
  dialects[p.slug] = [p.dialect[0], p.dialect[1]];
  callLines[p.slug] = [p.quote[0], p.quote[1]];
}

const demos: { key: RegionKey; label: string; reply: string }[] = [
  { key: "bac", label: "Bắc", reply: "Vất vả quá nhỉ, về nhà nghỉ ngơi đi nhé. Đã ăn gì chưa đấy?" },
  { key: "nam", label: "Nam", reply: "Trời, mệt dữ vậy hả. Về tắm cái rồi ăn gì đó ngon ngon đi nè." },
  { key: "trung", label: "Trung", reply: "Mệt rứa hả em, nghỉ ngơi đi nghe, ăn chi chưa rứa?" },
];

// Scripted preview of the Drama Room: a group chat that escalates until someone crashes in.
type DramaLine = { name: string; text: [string, string]; sys?: boolean; me?: boolean };
// Scripted preview of the Drama Room: everyone is fighting over YOU until someone crashes in.
const dramaScript: DramaLine[] = [
  { name: "", sys: true, text: ["☕ Chủ đề: tối nay ai được đưa bạn đi xem phim?", "☕ Topic: who gets to take you to the movies tonight?"] },
  { name: "Hoàng", text: ["Em đi với anh nha, anh đặt 2 ghế cuối rồi 😏", "You're coming with me, I booked the back-row seats 😏"] },
  { name: "Khôi", text: ["Đừng nghe ổng. Hôm qua em nói ghét phim hành động mà, qua ăn tối rooftop với anh nè 🌃", "Don't listen to him. You told me you hate action movies — rooftop dinner with me instead 🌃"] },
  { name: "Hoàng", text: ["Ê Khôi im đi ba, em ấy hỏi anh trước 🙄", "Shut it Khôi, she asked me first 🙄"] },
  { name: "Bạn", me: true, text: ["Khoan… hai người đang giành em đó hả? 👀", "Wait… are you two fighting over me? 👀"] },
  { name: "Khôi", text: ["Tất nhiên rồi, em xứng đáng với người tốt nhất 💘", "Obviously. You deserve the best 💘"] },
  { name: "", sys: true, text: ["🔔 Linh vừa vào nhóm chat mà không ai mời…", "🔔 Linh joined the chat uninvited…"] },
  { name: "Linh", text: ["Ủa Hoàng? Hôm qua anh mới hứa đi xem phim với em mà 🙂", "Uh, Hoàng? You promised ME that movie yesterday 🙂"] },
  { name: "Hoàng", text: ["…Em ơi, nghe anh giải thích 😰", "…Babe, let me explain 😰"] },
];
const dramaHeat = [18, 26, 41, 48, 55, 62, 78, 90, 96];
const pokeOptions: { label: [string, string]; lines: DramaLine[] }[] = [
  { label: ["🫣 Em chọn Khôi", "🫣 I'm siding with Khôi"], lines: [
    { name: "Bạn", me: true, text: ["Em đứng về phía Khôi nha 😌", "I'm siding with Khôi 😌"] },
    { name: "Khôi", text: ["Thấy chưa Hoàng? Thua rồi thì về đi 😎", "See, Hoàng? Go home, you lost 😎"] },
    { name: "Hoàng", text: ["KHOAN! Cho anh một cơ hội nữa thôi mà 😭", "WAIT! Just give me one more chance 😭"] } ] },
  { label: ["🌀 Tung tin đồn", "🌀 Drop a rumor"], lines: [
    { name: "Bạn", me: true, text: ["Nghe nói có người đang nhắn tin với người yêu cũ lúc 2h sáng… 👀", "I heard someone texts their ex at 2 AM… 👀"] },
    { name: "Hoàng", text: ["Không phải anh!! Khôi đó!! 😳", "Not me!! It's Khôi!! 😳"] },
    { name: "Khôi", text: ["Xạo vừa thôi, screenshot đâu đưa ra coi 🧾", "Liar. Show the screenshot then 🧾"] } ] },
  { label: ["💅 Đá cả hai", "💅 Dump both of you"], lines: [
    { name: "Bạn", me: true, text: ["Thôi, em đi xem phim một mình. Bye 💅", "Nah, I'm going to the movies alone. Bye 💅"] },
    { name: "Khôi", text: ["Em ơi đừng mà 😭 Tại Hoàng hết!", "No wait 😭 It's all Hoàng's fault!"] },
    { name: "Hoàng", text: ["Anh mua bắp nước luôn, em quay lại đi 🍿🥺", "I'll buy the popcorn too, please come back 🍿🥺"] } ] },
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
  const [caller, setCaller] = useState(7);
  const [dock, setDock] = useState(false);
  const [dramaStep, setDramaStep] = useState(1);
  const dramaFeed = useRef<HTMLDivElement>(null);
  const [pokes, setPokes] = useState<DramaLine[]>([]);
  const [pops, setPops] = useState<number[]>([]);
  const poke = (o: (typeof pokeOptions)[number]) => { setPokes((p) => [...p.slice(-3), ...o.lines]); const id = Date.now(); setPops((p) => [...p, id]); window.setTimeout(() => setPops((p) => p.filter((x) => x !== id)), 1600); };
  useEffect(() => { const onScroll = () => { const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 500; setDock(window.scrollY > 700 && !nearEnd); }; onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); return () => window.removeEventListener("scroll", onScroll); }, []);
  const callee = lineup[caller] ?? ADDED_FEATURED_PERSONAS[0];
  const shown = lineup.filter((p) => gender === "all" || p.gender === gender);
  useEffect(() => { const id = window.setInterval(() => setDemo((value) => (value + 1) % demos.length), 3000); return () => window.clearInterval(id); }, []);
  useEffect(() => { const id = window.setInterval(() => setDramaStep((s) => { if (s >= dramaScript.length + 2) { setPokes([]); return 1; } return s + 1; }), 1700); return () => window.clearInterval(id); }, []);
  useEffect(() => { dramaFeed.current?.scrollTo({ top: dramaFeed.current.scrollHeight, behavior: "smooth" }); }, [dramaStep, pokes]);
  useEffect(() => { setOnboarded(window.localStorage.getItem("tangpt-onboarded") === "1"); }, []);
  const current = demos[demo] ?? demos[0]!;
  useEffect(() => { setRegion(current.key); }, [current, setRegion]);
  // While TEST_GUEST_MODE is on nobody is sent to /login: new guests start onboarding.
  const guestTarget = onboarded ? "/app" : "/onboarding";
  const appTarget = TEST_GUEST_MODE ? guestTarget : "/app";
  const aiTarget = TEST_GUEST_MODE ? (onboarded ? "/app/ai" : "/onboarding") : "/app/ai";
  const dramaTarget = "/app/drama";
  return <main className="marketing-shell">
    <header className="marketing-nav"><Link to="/" className="brand"><span>Tán</span>GPT<i /></Link><div className="nav-side"><LangToggle />{userId ? <Button asChild variant="outline"><Link to={appTarget}>{t("Đoạn chat", "My chats")}</Link></Button> : <Button asChild variant="outline"><Link to="/login" search={{ mode: "login" }}>{t("Đăng nhập", "Log in")}</Link></Button>}</div></header>
    <section className="hero-band">
      <div className="hero-copy fade-up">
        <div className="eyebrow"><MapPin className="size-4" /> {t("Đúng giọng. Đúng duyên.", "Right dialect. Right charm.")}</div>
        <h1>{t("Tin nhắn lúc 2 giờ sáng, không bao giờ bị seen.", "Your 2am texts. Never left on read.")}</h1>
        <p>{t("Chọn crush AI của bạn. Nhắn, gọi video, nghe giọng quê — và để họ thả thính lại.", "Pick your AI crush. Text, video call, hear their hometown accent — and let them flirt back.")}</p>
        <div className="flex flex-col gap-3 sm:flex-row"><Button asChild variant="gradient" size="lg">{TEST_GUEST_MODE || userId ? <Link to={appTarget}>{t("Dùng thử miễn phí", "Try it free")} <ArrowRight /></Link> : <Link to="/login" search={{ mode: "signup" }}>{t("Dùng thử miễn phí", "Try it free")} <ArrowRight /></Link>}</Button><Button variant="outline" size="lg" onClick={() => document.getElementById("lineup")?.scrollIntoView({ behavior: "smooth" })}>{t("Xem ai đang online", "See who's online")}</Button></div>
        <div className="hero-faces" aria-label={t("Nhân vật đang online", "Characters online")}>{lineup.map((p) => <Link key={p.slug} to="/app/start/$slug" params={{ slug: p.slug }} className="hero-face"><span className="hero-face-ring"><img src={p.photo} alt="" /></span><small>{p.name}</small></Link>)}</div>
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
    <section className="drama-band" aria-labelledby="drama-title">
      <div className="drama-glow" aria-hidden="true" />
      <div className="drama-copy">
        <span className="drama-live"><i />{t("ĐANG CĂNG · 1.420 người đang hóng", "LIVE NOW · 1,420 people watching")}</span>
        <h2 id="drama-title" className="drama-title">{t("Họ đang ", "They're ")}<em>{t("cãi nhau", "fighting")}</em>{t(" vì bạn.", " over you.")}</h2>
        <p className="lead">{t("Kéo 2–5 người vào một nhóm chat, ném vào một tin đồn — rồi chen vào, tung bằng chứng, chọn phe. Coi chừng có người lạ nhảy vào giữa chừng.", "Pull 2–5 of them into one group chat, throw in a rumor — then butt in, drop receipts, pick a side. Watch out for someone crashing in.")}</p>
        <div className="drama-duel" aria-hidden="true">
          <div className="duel-side"><img src={hoangPhoto.url} alt="" /><b>Hoàng</b><small>{t("🎟️ Vé xem phim", "🎟️ Movie tickets")}</small></div>
          <div className="duel-vs"><span>{t("giành BẠN", "for YOU")}</span><em>🔥 {dramaHeat[Math.min(dramaStep, dramaHeat.length) - 1] ?? 0}%</em></div>
          <div className="duel-side"><img src={khoiPhoto} alt="" /><b>Khôi</b><small>{t("🌃 Hẹn rooftop", "🌃 Rooftop date")}</small></div>
        </div>
        <Button asChild variant="gradient" size="lg" className="drama-cta"><Link to={dramaTarget}><Flame aria-hidden /> {t("Vào hóng ngay", "Jump into the drama")} <ArrowRight /></Link></Button>
        <p className="drama-assure">{t("Miễn phí · Chọn 2–5 nhân vật · Mỗi trận một cái kết khác", "Free · Pick 2–5 characters · Every round ends differently")}</p>
        <p className="ai-disclosure"><Bot /> {t("Phòng drama là trò chơi với nhân vật AI. Mọi lời qua tiếng lại đều do AI tạo ra.", "The drama room is a game with AI characters. Every line is AI-generated.")}</p>
      </div>
      <div className="drama-stage">
        <div className="drama-danmaku" aria-hidden="true">{[t("🍿 chọn Khôi đi", "🍿 pick Khôi"), t("🤣 toang rồi Hoàng", "🤣 he's done"), t("💅 đá hết đi", "💅 dump them all"), t("👀 Linh là ai?", "👀 who's Linh?")].map((d, i) => <span key={i} style={{ animationDelay: `${i * 1.3}s`, top: `${18 + i * 18}%` }}>{d}</span>)}</div>
        {pops.map((x) => <span key={x} className="drama-pop" aria-hidden="true">🍿</span>)}
        <div className={`drama-mock ${dramaHeat[Math.min(dramaStep, dramaHeat.length) - 1] ?? 0 > 70 ? "hot" : ""}`}>
          <div className="drama-mock-top">
            <span className="drama-mock-title">{t("Nhóm: Ai được hẹn bạn tối nay?", "Group: Who gets your date tonight?")}</span>
            <span className="drama-heat" role="meter" aria-valuenow={dramaHeat[Math.min(dramaStep, dramaHeat.length) - 1] ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label={t("Độ nóng", "Drama heat")}><i style={{ width: `${dramaHeat[Math.min(dramaStep, dramaHeat.length) - 1] ?? 0}%` }} /><em>🔥 {dramaHeat[Math.min(dramaStep, dramaHeat.length) - 1] ?? 0}</em></span>
          </div>
          <div className="drama-mock-feed" ref={dramaFeed} aria-hidden="true">
            {[...dramaScript.slice(0, dramaStep), ...pokes].map((l, i) => l.sys
              ? <div key={i} className="drama-mock-sys">{t(l.text[0], l.text[1])}</div>
              : <div key={i} className={`drama-mock-msg ${l.me ? "me" : l.name === "Linh" ? "her" : "him"}`}>
                {!l.me && <img src={lineup.find((p) => p.name === l.name)?.photo ?? ""} alt="" />}
                <div><strong>{l.me ? t("Bạn", "You") : l.name}</strong><p>{t(l.text[0], l.text[1])}</p></div>
              </div>)}
          </div>
          <div className="drama-mock-cards">{pokeOptions.map((o) => <button type="button" key={o.label[1]} onClick={() => poke(o)} aria-label={t(o.label[0], o.label[1])}>{t(o.label[0], o.label[1])}</button>)}</div>
        </div>
      </div>
    </section>
    <section className="journal-band"><div className="section-heading"><span>{t("NHẬT KÝ RIÊNG", "HER JOURNAL")}</span><h2>{t("Cô ấy nhớ cả những điều nhỏ nhặt.", "She remembers the little things.")}</h2></div><div><JournalPreview /><p className="ai-disclosure"><Bot /> {t("Nhật ký được tạo bởi AI, dựa trên những cuộc trò chuyện của bạn.", "AI-generated journal entries based on your conversations.")}</p></div></section>
    <section className="videocall-band">
      <div className="vc-copy">
        <div className="section-heading"><span>{t("GỌI VIDEO", "VIDEO CALL")}</span><h2>{t("Nhìn thấy họ. Nghe giọng họ. Như một cuộc gọi thật.", "See them. Hear them. Like a real call.")}</h2></div>
        <p className="lead">{t("Gọi video bất cứ ai, bất cứ lúc nào — họ phản hồi bằng giọng nói và biểu cảm thật, đúng chất vùng miền bạn chọn.", "Call anyone, anytime — they respond with real voice and expression, in the regional voice you chose.")}</p>
        <div className="vc-picker" role="tablist">{lineup.map((p, i) => <Button variant="ghost" type="button" role="tab" aria-selected={caller === i} key={p.name} className={caller === i ? "active" : ""} onClick={() => setCaller(i)}><img src={p.photo} alt="" /><span>{p.name}</span></Button>)}</div>
        <Button asChild variant="gradient" size="lg" className="w-fit"><Link to="/app/start/$slug" params={{ slug: callee.slug }} search={{ call: true }}><Video /> {t(`Gọi ${callee.name}`, `Call ${callee.name}`)}</Link></Button>
        <p className="ai-disclosure"><Bot /> {t("Cuộc gọi là với nhân vật AI — khuôn mặt, biểu cảm và giọng nói đều do AI tạo ra, không phải người thật.", "The call is with an AI character — the face, expressions and voice are all AI-generated, never a real person.")}</p>
      </div>
      <div className="vc-stage" aria-hidden="true">
        <div className="vc-mock">
          {callee.video ? <video key={callee.slug} src={callee.video} poster={callee.photo} autoPlay loop muted playsInline aria-label={t(`Video giới thiệu ${callee.name}`, `${callee.name} introduction video`)} /> : <img key={callee.name} src={callee.photo} alt="" />}
          <b className="ai-badge vc-badge">AI</b>
          <span className="vc-status"><i />{t(`${callee.name} · AI · Đang gọi`, `${callee.name} · AI · On the call`)}<span className="voice-wave" aria-hidden><i /><i /><i /><i /></span></span><p key={`sub-${callee.slug}`} className="vc-subtitle">{t(callLines[callee.slug]?.[0] ?? "", callLines[callee.slug]?.[1] ?? "")}</p>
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
    <div className={`sticky-dock${dock ? " show" : ""}`} aria-hidden={!dock}><div className="dock-faces">{lineup.slice(0, 4).map((p) => <img key={p.slug} src={p.photo} alt="" />)}</div><span>{t(`${lineup.length} người đang online`, `${lineup.length} online now`)}</span><Link to="/app/start/$slug" params={{ slug: "linh-ha-noi" }} tabIndex={dock ? 0 : -1}><MessageCircle /> {t("Nhắn ngay", "Text now")}</Link></div>
    <Paywall open={paywall} onOpenChange={setPaywall} />
  </main>;
}
