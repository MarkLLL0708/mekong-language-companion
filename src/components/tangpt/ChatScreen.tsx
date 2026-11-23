import { DIALECTS, ICEBREAKERS } from "@/lib/persona-intros";
import { LISTEN_MODES, listenOpeners, type ListenMode } from "@/lib/shendeng";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AudioLines, BookHeart, Brain, CalendarCheck, Check, ChevronDown, ChevronLeft, Eye, Gift as GiftIcon, Hash, ImagePlus, LoaderCircle, MapPin, MoreHorizontal, Phone, Plus, RefreshCw, Sparkles, SendHorizontal, Theater, Trash2, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Paywall } from "./Paywall";
import { LangToggle, useLang } from "./Language";
import { MemorySheet } from "./MemorySheet";
import { JournalSheet } from "./JournalSheet";
import { VideoCall } from "./VideoCall";
import { companionReply } from "@/lib/companion.functions";
import { supabase } from "@/integrations/supabase/client";
import { dayLabel, personaPronoun } from "@/lib/tangpt-companions";
import { toast } from "sonner";
import { readModelOverride } from "@/lib/tangpt-config";
import { useOverlayFlag } from "@/lib/debug-bus";
import { ACCEPTED_IMAGE_TYPES, imageErrorText, prepareImage } from "@/lib/tangpt-image";
import { GiftTray } from "./GiftTray";
import { sendBackFor } from "@/lib/chat-reactions";
import { AudioMessage } from "./AudioMessage";
import { ReplyProgress } from "./ReplyProgress";
import { pickVoiceNotes } from "@/lib/voice-notes";
import { GiftBurst } from "./GiftBurst";
import { ReactionBurst } from "./ReactionBurst";
import { burstSwarm } from "@/lib/reaction-burst";
import { TasksSheet } from "./TasksSheet";
import { wantsCall } from "@/lib/call-stage";
import { giftChatText, parseGiftChat, type Gift } from "@/lib/call-gifts";
import { OurStorySheet } from "./OurStorySheet";
import { paceDelay, routineFor } from "@/lib/persona-routine";
import { LEVELS, progressFor } from "@/lib/relationship-progress";
import { SCENARIOS, parseReminder, scenarioById } from "@/lib/chat-extras";

type Message = { id: string; from: "me" | "her"; text: string; status?: "sent" | "seen"; createdAt: string; image?: string; proactive?: boolean };
type Companion = {
  id: string; name: string; personality: string; mode: string; region: string;
  address_self: string; address_other: string; persona_gender: string; welcome_enabled: boolean; intimate_mode?: boolean;
  persona_slug: string; vidu_avatar_image_url: string; video_call_enabled: boolean;
  relationship_score: number; created_at: string;
};

const PAGE = 50;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const gap = () => 300 + Math.random() * 600;
const typingTime = (text: string) => Math.min(3500, Math.max(700, text.length * 40));

function quickChips(region: string, other: string, vi: boolean): string[] {
  if (!vi) return ["What are you up to?", "How was your day?", "Free this weekend?", "Tell me something fun"];
  if (region === "nam") return [`${other} đang làm gì đó?`, `Hôm nay của ${other} sao rồi nè?`, `Cuối tuần này ${other} rảnh hông?`, `Kể chuyện vui đi ${other}`];
  if (region === "trung") return [`${other} đang làm chi rứa?`, `Hôm ni của ${other} răng rồi?`, `Cuối tuần ni ${other} rảnh không nghe?`, `Kể chuyện vui đi ${other}`];
  if (region === "tay") return [`${other} đang làm gì đó?`, `Hôm nay của ${other} sao rồi nghen?`, `Cuối tuần này ${other} rảnh hôn?`, `Kể chuyện vui đi ${other}`];
  return [`${other} đang làm gì thế?`, `Hôm nay của ${other} thế nào?`, `Cuối tuần này ${other} rảnh không nhé?`, `Kể chuyện vui đi ${other}`];
}

const PAIRS: [string, string][] = [["mình", "bạn"], ["em", "anh"], ["anh", "em"], ["tớ", "cậu"], ["tui", "bạn"]];

type Row = { id: string; role: string; content: string; created_at: string };
const toMessage = (row: Row): Message => ({
  id: row.id, from: row.role === "assistant" ? "her" : "me", text: row.content, status: "seen", createdAt: row.created_at,
});

export function ChatScreen({ companionId, autoCall = false, initialDraft }: { companionId: string; autoCall?: boolean; initialDraft?: string | undefined }) {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [missing, setMissing] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const voiceNoteIds = useMemo(() => pickVoiceNotes(messages), [messages]);
  const [draft, setDraft] = useState(initialDraft ?? "");
  const [typing, setTyping] = useState(false);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  const [readingId, setReadingId] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [pending, setPending] = useState<{ dataUrl: string } | null>(null);
  const [callOpen, setCallOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const welcomedRef = useRef(false);
  const autoCalledRef = useRef(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setClock(new Date()), 60000); return () => window.clearInterval(id); }, []);
  const [giftOpen, setGiftOpen] = useState(false);
  const [suggested, setSuggested] = useState<string | null>(null);
  const [plusOpen, setPlusOpen] = useState(false);
  const [sceneOpen, setSceneOpen] = useState(false);
  const [scenario, setScenario] = useState("free");
  const [listenMode, setListenMode] = useState<ListenMode | null>(null);
  const [suggestAt, setSuggestAt] = useState(0);
  const [tasksHint, setTasksHint] = useState(false);
  const [topicOpen, setTopicOpen] = useState(false);
  const [avatarOk, setAvatarOk] = useState(true);
  const [burst, setBurst] = useState<{ id: number; gift: Gift } | null>(null);
  const [rburst, setRburst] = useState<{ id: number; emoji: string; swarm: string[] } | null>(null);
  const fireReaction = useCallback((text: string) => {
    const swarm = burstSwarm(text); if (!swarm) return;
    const id = Date.now(); setRburst({ id, emoji: text.trim(), swarm });
    window.setTimeout(() => setRburst((b) => (b?.id === id ? null : b)), 3600);
  }, []);

  useEffect(() => {
    try {
      setScenario(window.localStorage.getItem(`tangpt-scene-${companionId}`) ?? "free");
      setTasksHint(window.localStorage.getItem("tangpt-tasks-hint") !== "seen");
    } catch { /* storage unavailable */ }
  }, [companionId]);
  function pickScenario(id: string) {
    setScenario(id); setSceneOpen(false); setSuggestAt(0);
    try { window.localStorage.setItem(`tangpt-scene-${companionId}`, id); } catch { /* ignore */ }
  }
  useEffect(() => {
    if (!tasksHint) return;
    const timer = window.setTimeout(() => dismissHint(), 5000);
    return () => window.clearTimeout(timer);
  }, [tasksHint]);
  function dismissHint() {
    setTasksHint(false);
    try { window.localStorage.setItem("tangpt-tasks-hint", "seen"); } catch { /* ignore */ }
  }
  function openTasks() {
    setTasksOpen(true); setTasksHint(false);
    try { window.localStorage.setItem("tangpt-tasks-hint", "seen"); } catch { /* ignore */ }
  }

  useEffect(() => { if (autoCall && companion && !autoCalledRef.current) { autoCalledRef.current = true; setCallOpen(true); } }, [autoCall, companion]);
  useOverlayFlag("chat-menu", menuOpen);
  useOverlayFlag("memory-sheet", memoryOpen);
  useOverlayFlag("journal-sheet", journalOpen);
  useOverlayFlag("paywall", paywall);

  const showBubbles = useCallback(async (bubbles: { text: string; delay_ms?: number; image_url?: string; caption_hint?: string }[], firstQuick = false, proactive = false) => {
    let first = true;
    for (const bubble of bubbles) {
      const line = bubble.text.trim();
      if (!line) continue;
      setTyping(true);
      const delay = bubble.delay_ms ?? typingTime(line);
      // After a long wait (e.g. a photo being read), the first line arrives almost at once.
      await wait(first && firstQuick ? Math.min(delay, 500) : delay);
      const lead = first;
      first = false;
      setTyping(false);
      const id = crypto.randomUUID();
      if (!bubble.image_url) fireReaction(line);
      setMessages((list) => [...list, {
        id, from: "her", text: line, createdAt: new Date().toISOString(),
        ...(proactive && lead ? { proactive: true } : {}),
        ...(bubble.image_url ? { image: bubble.image_url } : {}),
      }]);
      await wait(gap());
    }
    setTyping(false);
  }, [fireReaction]);


  useEffect(() => {
    let active = true;
    welcomedRef.current = false;
    (async () => {
      const { data } = await supabase
        .from("companions")
        .select("id, name, personality, mode, region, address_self, address_other, persona_gender, welcome_enabled, intimate_mode, persona_slug, vidu_avatar_image_url, video_call_enabled, relationship_score, created_at")
        .eq("id", companionId)
        .maybeSingle();
      if (!active) return;
      if (!data) { setMissing(true); return; }
      // Fall back to the source persona's call portrait for companions created before it was set.
      if (!data.vidu_avatar_image_url) {
        // Older chats may have no character link saved; match the published character by name instead.
        const base = supabase.from("personas").select("vidu_avatar_image_url").eq("published", true);
        const { data: persona } = await (data.persona_slug ? base.eq("slug", data.persona_slug) : base.eq("name", data.name)).limit(1).maybeSingle();
        if (persona?.vidu_avatar_image_url) data.vidu_avatar_image_url = persona.vidu_avatar_image_url;
      }
      if (!active) return;
      setCompanion(data as Companion);
      setMissing(false);
      const { data: rows } = await supabase
        .from("companion_messages")
        .select("id, role, content, created_at")
        .eq("companion_id", companionId)
        .order("created_at", { ascending: false })
        .limit(PAGE);
      if (!active) return;
      const list = ((rows ?? []) as Row[]).slice().reverse().map(toMessage);
      setMessages(list);
      setHasMore((rows ?? []).length === PAGE);
      window.setTimeout(() => endRef.current?.scrollIntoView(), 30);

      if (welcomedRef.current) return;
      welcomedRef.current = true;
      try {
        // A due reminder turns the welcome into an active check-in from the character.
        const { data: due } = await supabase.from("companion_reminders").select("id,title")
          .eq("companion_id", companionId).eq("done", false).is("notified_at", null)
          .lte("due_at", new Date().toISOString()).order("due_at").limit(1).maybeSingle();
        if (due) await supabase.from("companion_reminders").update({ notified_at: new Date().toISOString() }).eq("id", due.id);
        const result = await companionReply({ data: { companion_id: companionId, mode: "welcome_back", ...(due ? { reminder_note: due.title } : {}), ...(readModelOverride() ? { model_override: readModelOverride()! } : {}) } });
        if (active && result.messages?.length) await showBubbles(result.messages, false, true);
      } catch { /* im lặng, không làm phiền người dùng */ }
    })();
    return () => { active = false; };
  }, [companionId, showBubbles]);

  useEffect(() => { if (!loadingOlder) endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing, loadingOlder]);

  async function loadOlder() {
    const thread = threadRef.current;
    const oldest = messages[0];
    if (!thread || !oldest || loadingOlder || !hasMore) return;
    setLoadingOlder(true);
    const before = thread.scrollHeight;
    const { data: rows } = await supabase
      .from("companion_messages")
      .select("id, role, content, created_at")
      .eq("companion_id", companionId)
      .lt("created_at", oldest.createdAt)
      .order("created_at", { ascending: false })
      .limit(PAGE);
    const older = ((rows ?? []) as Row[]).slice().reverse().map(toMessage);
    setHasMore((rows ?? []).length === PAGE);
    if (older.length) {
      setMessages((list) => [...older, ...list]);
      window.setTimeout(() => { thread.scrollTop += thread.scrollHeight - before; }, 0);
    }
    setLoadingOlder(false);
  }

  function onScroll() {
    if ((threadRef.current?.scrollTop ?? 99) < 40) void loadOlder();
  }

  async function savePair(self: string, other: string) {
    if (!companion) return;
    setCompanion({ ...companion, address_self: self, address_other: other });
    setMenuOpen(false);
    await supabase.from("companions").update({ address_self: self, address_other: other }).eq("id", companion.id);
    toast.success(t("Đã đổi cách xưng hô", "Address pair updated"));
  }

  async function toggleIntimate(value: boolean) {
    if (!companion) return;
    setCompanion({ ...companion, intimate_mode: value });
    await supabase.from("companions").update({ intimate_mode: value }).eq("id", companion.id);
  }
  async function toggleWelcome(value: boolean) {
    if (!companion) return;
    setCompanion({ ...companion, welcome_enabled: value });
    await supabase.from("companions").update({ welcome_enabled: value }).eq("id", companion.id);
  }

  async function deleteCompanion() {
    if (!companion) return;
    if (!window.confirm(t("Xóa nhân vật này và toàn bộ dữ liệu?", "Delete this companion and all its data?"))) return;
    await supabase.from("companions").delete().eq("id", companion.id);
    navigate({ to: "/app/ai", replace: true });
  }

  async function pickImage(file: File | undefined) {
    if (!file) return;
    try {
      const prepared = await prepareImage(file);
      setPending({ dataUrl: prepared.dataUrl });
    } catch (error) {
      toast.error(imageErrorText(error, lang === "vi"));
    }
  }

  async function send(value: string) {
    const text = value.trim();
    const image = pending?.dataUrl;
    if ((!text && !image) || typing) return;
    const mine: Message = { id: crypto.randomUUID(), from: "me", text, status: "sent", createdAt: new Date().toISOString(), ...(image ? { image } : {}) };
    setMessages((list) => [...list, mine]);
    setDraft("");
    // Asking for a call in chat opens it straight away; no button needed.
    if (canCall && text && wantsCall(text)) { window.setTimeout(() => setCallOpen(true), 600); return; }
    setPending(null);
    if (fileRef.current) fileRef.current.value = "";
    setTyping(true);
    setReadingPhoto(Boolean(image));
    setAwaiting(true);
    setReadingId(image ? mine.id : null);
    const startedAt = Date.now();
    const reminder = !image ? parseReminder(text) : null;
    if (reminder) {
      void supabase.from("companion_reminders").insert({ companion_id: companionId, title: reminder.title, due_at: reminder.dueAt.toISOString() })
        .then(({ error }) => { if (!error) toast.success(t("Đã thêm vào Lời nhắc 📅", "Added to your reminders 📅"), { action: { label: t("Xem", "View"), onClick: () => openTasks() } }); });
    }

    let bubbles: { text: string; delay_ms?: number; image_url?: string; caption_hint?: string }[] = [];
    try {
      const result = await companionReply({ data: { companion_id: companionId, message: text, ...(image ? { image_data: image } : {}), ...(scenario !== "free" ? { scenario } : {}), ...(listenMode ? { listen_mode: listenMode } : {}), ...(readModelOverride() ? { model_override: readModelOverride()! } : {}) } });
      bubbles = result.messages ?? [];
      setReadingPhoto(false);
      setAwaiting(false);
      setReadingId(null);

    } catch (error) {
      setTyping(false);
      setReadingPhoto(false);
      setAwaiting(false);
      setReadingId(null);
      const raw = error instanceof Error ? error.message : String(error);
      if (raw.includes("limit_reached")) { setPaywall(true); return; }
      if (raw.includes("age_not_confirmed")) { navigate({ to: "/onboarding" }); return; }
      if (raw.includes("credits")) { toast.error(t("Hết lượt AI của ứng dụng, thử lại sau nha.", "The app's AI quota is used up, please try later.")); return; }
      if (raw.includes("rate_limited")) { toast.error(t("Nhắn hơi nhanh rồi, chờ chút nha.", "Too many messages, please slow down.")); return; }
      toast.error(t("Chưa gửi được, thử lại giúp mình nha.", "Could not send, please try again."));
      return;
    }

    setMessages((list) => list.map((item) => (item.id === mine.id ? { ...item, status: "seen" } : item)));
    // Busy moments (work, commute, asleep) take a little longer before she starts typing.
    const extra = companion ? paceDelay(routineFor(companion.region).pace) - (Date.now() - startedAt) : 0;
    if (extra > 0) await wait(extra);
    await showBubbles(bubbles, Date.now() - startedAt > 2500);
    void supabase.from("companions").select("relationship_score").eq("id", companionId).maybeSingle()
      .then(({ data }) => { if (data) setCompanion((c) => (c ? { ...c, relationship_score: data.relationship_score } : c)); });
  }

  const vi = lang === "vi";
  const name = companion?.name ?? t("Nhân vật", "Character");
  const who = personaPronoun(companion?.persona_gender, vi);
  const chips = quickChips(companion?.region ?? "bac", companion?.address_other ?? t("bạn", "you"), vi);

  if (missing) return <main className="chat-screen chat-oled">
    <header className="chat-header">
      <Button asChild variant="ghost" size="icon" aria-label={t("Quay lại", "Back")}><Link to="/app/ai"><ChevronLeft /></Link></Button>
      <div className="min-w-0"><strong>{t("Không tìm thấy", "Not found")}</strong></div>
    </header>
    <div className="empty-state" style={{ padding: "32px 16px", textAlign: "center" }}>
      <p>{t("Cuộc trò chuyện này không còn nữa.", "This conversation is no longer available.")}</p>
      <Button asChild className="mt-4"><Link to="/app/ai">{t("Về danh sách nhân vật", "Back to characters")}</Link></Button>
    </div>
  </main>;

  function onReactionSent(emoji: string) {
    setGiftOpen(false); setSuggested(null);
    fireReaction(emoji);
    void send(emoji);
  }

  function onGiftSent(gift: Gift) {
    setGiftOpen(false);
    setBurst({ id: Date.now(), gift });
    window.setTimeout(() => setBurst(null), 3200);
    void send(giftChatText(gift, vi));
  }

  function dictate() {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechLike; webkitSpeechRecognition?: new () => SpeechLike };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) { toast(t("Trình duyệt này chưa hỗ trợ nói thành chữ.", "Voice typing isn't supported in this browser.")); return; }
    const rec = new Ctor();
    rec.lang = vi ? "vi-VN" : "en-US";
    rec.onresult = (e) => { const said = e.results[0]?.[0]?.transcript ?? ""; if (said) setDraft((d) => (d ? `${d} ${said}` : said)); };
    rec.start();
    toast(t("Đang nghe…", "Listening…"));
  }

  const scene = scenarioById(scenario);
  const pool = scene.suggestions.length ? scene.suggestions.map((pair) => t(...pair)) : chips;
  const suggestion = pool[suggestAt % pool.length] ?? "";
  const canCall = Boolean(companion?.vidu_avatar_image_url) && companion?.video_call_enabled !== false;
  const topics: { emoji: string; label: string; prompt: string }[] = [
    { emoji: "🎬", label: t("Phim mới ra rạp", "Latest movies"), prompt: t("Dạo này có phim gì hay không? Kể mình nghe với", "Seen any good new movies lately? Tell me") },
    { emoji: "📱", label: t("Trend TikTok", "TikTok trends"), prompt: t("Dạo này lướt TikTok thấy trend gì vui không?", "Seen any fun TikTok trends lately?") },
    { emoji: "🍜", label: t("Quán ăn & cà phê", "Food & cafes"), prompt: t("Gần đây có quán ăn hay cà phê nào ngon không?", "Found any good food spots or cafes lately?") },
    { emoji: "🎵", label: t("Nhạc đang hot", "Trending music"), prompt: t("Dạo này nghe bài gì đang hot vậy?", "What songs are you into lately?") },
    { emoji: "✈️", label: t("Chuyến đi mơ ước", "Dream trip"), prompt: t("Nếu được đi đâu cuối tuần này thì đi đâu?", "If you could go anywhere this weekend, where?") },
  ];

  const routine = companion ? routineFor(companion.region, clock) : null;
  const prog = progressFor(companion?.relationship_score ?? 0);
  const levelInfo = LEVELS[prog.level]!;
  let lastDay = "";
  return <main className="chat-screen chat-oled">
    <header className="chat-top">
      <Link to="/app/ai" className="icon-pill" aria-label={t("Quay lại", "Back")}><ChevronLeft size={22} /></Link>
      <div className="chat-top-id">
        <div className="chat-top-avatar">
          {companion?.vidu_avatar_image_url && avatarOk
            ? <img src={companion.vidu_avatar_image_url} alt="" onError={() => setAvatarOk(false)} />
            : <span>{name[0]}</span>}
          <i className="online-dot" aria-hidden />
        </div>
        <strong>{name} <em className="ai-chip">AI</em></strong>
        {companion?.persona_slug && DIALECTS[companion.persona_slug] && <small className="chat-dialect">{t(...DIALECTS[companion.persona_slug]!)}{companion.intimate_mode ? t(" · Thân mật", " · Intimate") : ""}</small>}
        {routine && <small className="life-status" role="status"><span aria-hidden>{routine.emoji}</span>{vi ? routine.vi : routine.en}{routine.pace === "slow" ? t(" · trả lời chậm", " · may reply slowly") : ""}</small>}
        {companion && <button type="button" className="level-chip" onClick={() => setStoryOpen(true)} aria-label={t(`Mức thân thiết: ${levelInfo.vi}. Xem câu chuyện của hai bạn`, `Closeness: ${levelInfo.en}. View your story`)}>
          <span aria-hidden>{levelInfo.emoji}</span>{vi ? levelInfo.vi : levelInfo.en}<span className="level-mini" aria-hidden><i style={{ width: `${prog.ratio * 100}%` }} /></span>
        </button>}
      </div>
      <div className="chat-top-actions">
        <LangToggle />
        <button type="button" className={`icon-pill${tasksHint ? " pulse-hint" : ""}`} aria-label={t("Lời nhắc", "Reminders")} onClick={openTasks}><CalendarCheck size={20} /></button>
        <button type="button" className="icon-pill" aria-label={t("Tùy chọn", "Options")} onClick={() => setMenuOpen((open) => !open)}><MoreHorizontal size={20} /></button>
      </div>
      {tasksHint && <div className="tasks-tip fade-up" role="status">
        <button type="button" className="tasks-tip-body" onClick={openTasks}>📅 {t(`Mới: nhờ ${name} nhắc bạn uống nước, ngủ sớm… — chạm để xem`, `New: ask ${name} to remind you to drink water, sleep early… — tap to see`)}</button>
        <button type="button" className="tasks-tip-close" aria-label={t("Đóng", "Close")} onClick={dismissHint}><X size={14} /></button>
      </div>}
    </header>
    {menuOpen && companion && <div className="chat-menu fade-up">
      <p>{t("Cách xưng hô", "Address pair")}: <strong>{companion.address_self} - {companion.address_other}</strong></p>
      <div className="flex flex-wrap gap-2">{PAIRS.map(([self, other]) => {
        const active = companion.address_self === self && companion.address_other === other;
        return <button type="button" key={`${self}-${other}`} className={active ? "chip chip-active" : "chip"} onClick={() => void savePair(self, other)}>
          {self} - {other}{active ? <Check size={14} /> : null}
        </button>;
      })}</div>
      <div className="menu-row">
        <span>{t("Chế độ thân mật", "Intimate mode")}</span>
        <Switch checked={companion.intimate_mode === true} onCheckedChange={(value) => void toggleIntimate(value)} aria-label={t("Chế độ thân mật", "Intimate mode")} />
      </div>
      <div className="menu-row">
        <span>{t("Lời chào khi quay lại", "Welcome-back greeting")}</span>
        <Switch checked={companion.welcome_enabled !== false} onCheckedChange={(value) => void toggleWelcome(value)} />
      </div>
      <button type="button" className="menu-item" onClick={() => { setMenuOpen(false); setMemoryOpen(true); }}>
        <Brain />{vi ? `${who} nhớ gì về bạn` : "What they remember about you"}
      </button>
      <button type="button" className="menu-item" onClick={() => { setMenuOpen(false); setStoryOpen(true); }}>
        <span aria-hidden>{levelInfo.emoji}</span>{t(`Câu chuyện của hai bạn · ${levelInfo.vi}`, `Our story · ${levelInfo.en}`)}
      </button>
      <button type="button" className="menu-item" onClick={() => { setMenuOpen(false); setJournalOpen(true); }}>
        <BookHeart />{t("Nhật ký", "Journal")}
      </button>
      <button type="button" className="menu-item" onClick={() => void deleteCompanion()}>
        <Trash2 />{t("Xóa nhân vật", "Delete companion")}
      </button>
    </div>}
    <div className="chat-thread" ref={threadRef} onScroll={onScroll}>
      {loadingOlder && <div className="thread-loader"><LoaderCircle className="animate-spin" /></div>}
      {messages.length === 0 && !loadingOlder && <div className="chat-welcome">
        <p className="chat-hint">{t("Nhắn một câu để bắt đầu nha. Đây là nhân vật AI, không phải người thật.", "Send a message to begin. This is an AI character, not a real person.")}</p>
        {companion?.persona_slug && ICEBREAKERS[companion.persona_slug] && <div className="chat-icebreakers">{ICEBREAKERS[companion.persona_slug]!.map(([v, e]) => <button type="button" key={e} disabled={typing} onClick={() => void send(t(v, e))}>{t(v, e)}</button>)}</div>}
        <div className="chat-feature-cards">
          <button type="button" onClick={openTasks}><CalendarCheck size={18} /><b>{t("Lời nhắc", "Reminders")}</b><small>{t("Nhờ người ấy nhắc bạn ăn, ngủ, nghỉ ngơi", "Ask them to remind you to eat, sleep, rest")}</small></button>
          <button type="button" onClick={() => setSceneOpen(true)}><Theater size={18} /><b>{t("Nhập vai", "Roleplay")}</b><small>{t("Chọn bối cảnh: đêm muộn, hẹn cà phê…", "Pick a scene: late night, cafe date…")}</small></button>
          <button type="button" onClick={() => setGiftOpen(true)}><GiftIcon size={18} /><b>{t("Tặng quà", "Gifts")}</b><small>{t("Một nụ hôn, cái ôm trăng sao…", "A kiss, a moon hug…")}</small></button>
        </div>
      </div>}
      {messages.map((message) => {
        const label = dayLabel(message.createdAt, vi);
        const separator = label !== lastDay ? label : null;
        lastDay = label;
        const gift = parseGiftChat(message.text);
        return <div key={message.id} className={message.from === "me" ? "msg-wrap msg-wrap-me" : "msg-wrap"}>
          {separator && <div className="date-sep"><span>{separator}</span></div>}
          {message.proactive && <div className="proactive-pill">{t(`${name} nhắn cho bạn lúc bạn vắng mặt`, `${name} texted you while you were away`)}</div>}
          {gift
            ? <div className="gift-card-msg"><span className="gift-card-emoji">{gift.emoji}</span><small>{t("Vừa tặng một món quà", "Just sent a gift")}</small><b>{gift.name}</b></div>
            : <div className={message.from === "me" ? "msg msg-me" : "msg msg-her"}>
                {message.image && (/\.(mp4|webm|mov)(\?|$)/i.test(message.image)
                  ? <video className="msg-image msg-video" src={message.image} controls playsInline preload="metadata" />
                  : <div className={`msg-photo${readingId === message.id ? " is-reading" : ""}`}>
                      <img className="msg-image" src={message.image} alt={t("Ảnh đã gửi", "Sent photo")} />
                      {readingId === message.id && <span className="msg-photo-note"><Eye size={13} aria-hidden />{t(`${name} đang xem…`, `${name} is looking…`)}</span>}
                    </div>)}
                {message.text && (/^(\p{Extended_Pictographic}|\u200d|\ufe0f|\s){1,8}$/u.test(message.text)
                  ? <p className="msg-big-emoji">{message.text}</p>
                  : message.from !== "me" && message.text.startsWith("📍")
                  ? <a className="place-card" href={`https://www.google.com/maps/search/${encodeURIComponent(message.text.replace(/^📍\s*/, ""))}`} target="_blank" rel="noreferrer"><MapPin size={18} aria-hidden /><span><b>{message.text.replace(/^📍\s*/, "")}</b><small>{t("Mở bản đồ", "Open in Maps")}</small></span></a>
                  : message.from !== "me" && !message.image && voiceNoteIds.has(message.id)
                    ? <AudioMessage companionId={companionId} text={message.text} />
                    : <p>{message.text}</p>)}
                {message.from !== "me" && message.id === messages[messages.length - 1]?.id && sendBackFor(message.text) && <button type="button" className="send-back-chip" onClick={() => { setSuggested(sendBackFor(message.text)); setGiftOpen(true); }}>{sendBackFor(message.text)} {t("Gửi lại", "Send one back")}</button>}
                {message.from === "me" && <small>{message.status === "seen" ? t("Đã xem", "Seen") : t("Đã gửi", "Sent")}</small>}
              </div>}
        </div>;
      })}
      {typing && <div className="typing" role="status"><i /><i /><i />{readingPhoto && <span className="typing-note">{t("Đang xem ảnh của bạn…", "Looking at your photo…")}</span>}
        <ReplyProgress active={awaiting} expectedMs={readingId ? 6000 : 3500} label={readingPhoto ? t("Đang xem ảnh của bạn", "Looking at your photo") : t(`${name} đang trả lời`, `${name} is replying`)} />
      </div>}
      <div ref={endRef} />
    </div>
    <div className="chat-dock">
      <div className="chat-suggest" role="toolbar" aria-label={t("Gợi ý", "Suggestions")}>
        <button type="button" className="chat-pill chat-pill-strong" disabled={typing} aria-label={t(`Gửi: ${suggestion}`, `Send: ${suggestion}`)} onClick={() => void send(suggestion)} onContextMenu={(e) => { e.preventDefault(); setDraft(suggestion); }} title={t("Giữ để sửa trước khi gửi", "Press and hold to edit first")}><Sparkles size={15} aria-hidden /><span>{suggestion}</span></button>
        <button type="button" className="chat-pill chat-pill-round" aria-label={t("Đổi gợi ý khác", "Show another suggestion")} title={t("Đổi gợi ý", "New suggestion")} onClick={() => setSuggestAt((n) => n + 1)}><RefreshCw size={16} aria-hidden /></button>
        <button type="button" className={`chat-pill chat-pill-scene${scenario !== "free" ? " on" : ""}`} aria-expanded={sceneOpen} onClick={() => { setSceneOpen((o) => !o); setTopicOpen(false); }}>
          <span aria-hidden>{scene.emoji}</span>{scenario === "free" ? t("Nhập vai", "Roleplay") : t(...scene.name)}<ChevronDown size={14} />
        </button>
        <button type="button" className={`chat-pill chat-pill-scene${topicOpen ? " on" : ""}`} aria-expanded={topicOpen} onClick={() => { setTopicOpen((o) => !o); setSceneOpen(false); }}>
          <Hash size={14} />{t("Chủ đề", "Topics")}<ChevronDown size={14} />
        </button>
        <span className="listen-modes" role="radiogroup" aria-label={t("Cách trò chuyện", "How to respond")}>
        {LISTEN_MODES.map((m) => <button type="button" role="radio" aria-checked={listenMode === m.id} key={m.id} className={`chat-pill chat-pill-scene${listenMode === m.id ? " on" : ""}`} onClick={() => { const on = listenMode !== m.id; setListenMode(on ? m.id : null); if (on && !typing) { void showBubbles(listenOpeners(m.id, companion?.address_self || "mình", companion?.address_other || "bạn").map((text) => ({ text }))).then(() => endRef.current?.scrollIntoView({ behavior: "smooth" })); } }}><span aria-hidden>{m.emoji}</span>{t(m.vi, m.en)}</button>)}
        </span>
      </div>
      {listenMode && (() => { const m = LISTEN_MODES.find((x) => x.id === listenMode); return m ? <p className="listen-hint" role="status">{m.emoji} {t(`${name} sẽ: ${m.vi.toLowerCase()} — chạm lại để tắt`, `${name} will: ${m.en.toLowerCase()} — tap again to turn off`)}</p> : null; })()}
      {(topicOpen || sceneOpen) && <div className="menu-dismiss" aria-hidden onClick={() => { setTopicOpen(false); setSceneOpen(false); }} />}
      {topicOpen && <div className="scene-menu fade-up" role="menu">
        {topics.map((topic) => <button key={topic.label} type="button" role="menuitem" onClick={() => { setTopicOpen(false); setDraft(topic.prompt); }}>
          <span aria-hidden>{topic.emoji}</span>{topic.label}
        </button>)}
      </div>}
      {sceneOpen && <div className="scene-menu fade-up" role="menu">
        {SCENARIOS.map((s) => <button key={s.id} type="button" role="menuitemradio" aria-checked={scenario === s.id} className={scenario === s.id ? "on" : ""} onClick={() => pickScenario(s.id)}>
          <span aria-hidden>{s.emoji}</span>{t(...s.name)}{scenario === s.id && <Check size={14} />}
        </button>)}
      </div>}
      {pending && <div className="composer-preview">
        <img src={pending.dataUrl} alt={t("Ảnh sắp gửi", "Photo to send")} />
        <button type="button" aria-label={t("Bỏ ảnh", "Remove photo")} onClick={() => { setPending(null); if (fileRef.current) fileRef.current.value = ""; }}><X size={14} /></button>
      </div>}
      <input ref={fileRef} type="file" accept={ACCEPTED_IMAGE_TYPES.join(",")} capture="environment" hidden
        onChange={(e) => void pickImage(e.target.files?.[0])} />
      <div className="chat-bar">
        <button type="button" className="bar-btn" aria-label={t("Nói để nhập", "Voice typing")} onClick={dictate}><AudioLines size={19} /></button>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void send(draft); }} placeholder={t("Nhắn cho mình đi…", "Message me…")} />
        {draft.trim() || pending
          ? <button type="button" className="bar-btn bar-send" onClick={() => void send(draft)} disabled={typing} aria-label={t("Gửi", "Send")}><SendHorizontal size={18} /></button>
          : <>
              <div className="plus-wrap">
                {plusOpen && <div className="plus-pop fade-up">
                  {canCall && <button type="button" className="bar-btn" aria-label={t("Gọi thoại", "Voice call")} onClick={() => { setPlusOpen(false); setCallOpen(true); }}><Phone size={18} /></button>}
                  <button type="button" className="bar-btn" aria-label={t("Gửi ảnh", "Send a photo")} disabled={typing} onClick={() => { setPlusOpen(false); fileRef.current?.click(); }}><ImagePlus size={18} /></button>
                </div>}
                <button type="button" className="bar-btn" aria-expanded={plusOpen} aria-label={t("Thêm", "More")} onClick={() => setPlusOpen((o) => !o)}>{plusOpen ? <ChevronDown size={19} /> : <Plus size={19} />}</button>
              </div>
              {canCall && <button type="button" className="bar-btn" aria-label={t("Gọi video", "Video call")} onClick={() => setCallOpen(true)}><Video size={19} /></button>}
              <button type="button" className="bar-btn bar-gift" aria-label={t("Tặng quà", "Send a gift")} onClick={() => setGiftOpen(true)}><GiftIcon size={19} /></button>
            </>}
      </div>
    </div>
    {giftOpen && companion && <div className="chat-sheet-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setGiftOpen(false); }}>
      <GiftTray companionId={companion.id} personaGender={companion.persona_gender} onSent={onGiftSent} onReaction={onReactionSent} suggested={suggested} onClose={() => { setGiftOpen(false); setSuggested(null); }} />
    </div>}
    {storyOpen && companion && <OurStorySheet companionId={companion.id} name={companion.name} score={companion.relationship_score ?? 0} since={companion.created_at} onClose={() => setStoryOpen(false)} />}
    {tasksOpen && companion && <TasksSheet companionId={companion.id} name={companion.name} onClose={() => setTasksOpen(false)} />}
    {burst && <GiftBurst key={burst.id} gift={burst.gift} combo={1} label={t(`Bạn đã tặng ${name} ${burst.gift.name[0].toLowerCase()} ${burst.gift.emoji}`, `You sent ${name} a ${burst.gift.name[1].toLowerCase()} ${burst.gift.emoji}`)} />}
    {rburst && <ReactionBurst key={rburst.id} emoji={rburst.emoji} swarm={rburst.swarm} />}
    {memoryOpen && companion && <MemorySheet companionId={companion.id} personaGender={companion.persona_gender}
      onClose={() => setMemoryOpen(false)} onWiped={() => { setMessages([]); setHasMore(false); }} />}
    {journalOpen && companion && <JournalSheet companionId={companion.id} name={companion.name} onClose={() => setJournalOpen(false)} />}
    {callOpen && companion && <VideoCall companionId={companion.id} companionName={companion.name} personaGender={companion.persona_gender}
      onClose={() => setCallOpen(false)} onUpgradeNeeded={() => { setCallOpen(false); setPaywall(true); }} />}
    <Paywall open={paywall} onOpenChange={setPaywall} />
  </main>;
}

type SpeechLike = { lang: string; start: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null };
