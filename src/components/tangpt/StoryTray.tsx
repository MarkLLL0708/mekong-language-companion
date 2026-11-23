import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { X, Send } from "lucide-react";
import { useLang } from "./Language";
import { useMediaUrls, usePublishedPersonas, type PersonaRow } from "@/lib/tangpt-personas";
import type { CompanionRow } from "@/lib/tangpt-companions";
import { dailyMoments, storyReplyText, type StoryMoment } from "@/lib/stories";

const SEEN_KEY = "tangpt-stories-seen";
const STORY_MS = 5000;
const REACTIONS = ["❤️", "😂", "🥺", "🔥"];

type Story = { companion: CompanionRow; persona: PersonaRow; moments: StoryMoment[] };

function readSeen(): string[] { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; } }

function StoryRing({ story, seen, onOpen }: { story: Story; seen: boolean; onOpen: () => void }) {
  const { t } = useLang();
  const [img] = useMediaUrls(story.persona.vidu_avatar_image_url ? [story.persona.vidu_avatar_image_url] : story.persona.gallery_urls.slice(0, 1));
  return <button type="button" className={`story-ring${seen ? " is-seen" : ""}`} onClick={onOpen}
    aria-label={t(`Xem khoảnh khắc của ${story.companion.name}${seen ? " (đã xem)" : ""}`, `View ${story.companion.name}'s moments${seen ? " (seen)" : ""}`)}>
    <span className="story-ring-art">{img ? <img src={img} alt="" /> : <b>{story.companion.name[0]}</b>}</span>
    <small>{story.companion.name}</small>
  </button>;
}

function StoryViewer({ story, onClose, onDone }: { story: Story; onClose: () => void; onDone: () => void }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const urls = useMediaUrls(story.moments.map((m) => m.image));
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reply, setReply] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const moment = story.moments[index]!;
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hold = paused || reply.length > 0;

  useEffect(() => { closeRef.current?.focus(); }, []);
  useEffect(() => { setElapsed(0); }, [index]);
  useEffect(() => {
    if (hold) return;
    const timer = setInterval(() => setElapsed((e) => e + 100), 100);
    return () => clearInterval(timer);
  }, [hold, index]);
  useEffect(() => { if (elapsed >= STORY_MS) next(); });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function next() {
    if (index < story.moments.length - 1) setIndex(index + 1);
    else onDone();
  }
  function send(text: string) {
    if (!text.trim()) return;
    navigate({ to: "/app/chat/$companionId", params: { companionId: story.companion.id }, search: { draft: storyReplyText(t(...moment.caption), text) } });
  }

  return <div className="story-viewer" role="dialog" aria-modal="true" aria-label={t(`Khoảnh khắc của ${story.companion.name}`, `${story.companion.name}'s moments`)}>
    <div className="story-progress" aria-hidden>
      {story.moments.map((m, i) => <i key={m.id}><b style={{ width: `${i < index ? 100 : i > index ? 0 : Math.min(100, (elapsed / STORY_MS) * 100)}%`, transition: reduced ? "none" : undefined }} /></i>)}
    </div>
    <header className="story-head">
      <div><strong>{story.companion.name}</strong><small>{story.persona.city} · {String(moment.hour).padStart(2, "0")}:00</small></div>
      <button ref={closeRef} type="button" className="story-icon-btn" onClick={onClose} aria-label={t("Đóng", "Close")}><X size={22} /></button>
    </header>
    <div className="story-media" onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
      {urls[index] ? <img src={urls[index]} alt={t(...moment.caption)} /> : <div className="story-skeleton" aria-hidden />}
      <button type="button" className="story-tap story-tap-prev" aria-label={t("Khoảnh khắc trước", "Previous moment")} onClick={() => setIndex((i) => Math.max(0, i - 1))} />
      <button type="button" className="story-tap story-tap-next" aria-label={t("Khoảnh khắc tiếp", "Next moment")} onClick={next} />
      <p className="story-caption">{t(...moment.caption)}</p>
    </div>
    <div className="story-reply">
      <div className="story-reactions">{REACTIONS.map((r) => <button key={r} type="button" onClick={() => send(r)} aria-label={t(`Thả ${r}`, `React ${r}`)}>{r}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); send(reply); }}>
        <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t(`Trả lời ${story.companion.name}…`, `Reply to ${story.companion.name}…`)} aria-label={t("Trả lời khoảnh khắc", "Reply to moment")} />
        <button type="submit" className="story-icon-btn" disabled={!reply.trim()} aria-label={t("Gửi", "Send")}><Send size={18} /></button>
      </form>
    </div>
  </div>;
}

/** Horizontal row of today's character moments above the conversation list. */
export function StoryTray({ companions }: { companions: CompanionRow[] }) {
  const { t } = useLang();
  const personas = usePublishedPersonas();
  const [seen, setSeen] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setSeen(readSeen()); setNow(new Date()); }, []);

  const stories = useMemo<Story[]>(() => {
    if (!now || !personas) return [];
    const bySlug = new Map(personas.map((p) => [p.slug, p]));
    const list = companions.flatMap((c) => {
      const persona = bySlug.get(c.persona_slug);
      const moments = persona ? dailyMoments(persona.slug, persona.gallery_urls.length ? persona.gallery_urls : [persona.vidu_avatar_image_url].filter(Boolean), now) : [];
      return persona && moments.length ? [{ companion: c, persona, moments }] : [];
    });
    const isSeen = (s: Story) => seen.includes(s.moments[s.moments.length - 1]!.id);
    return list.sort((a, b) => Number(isSeen(a)) - Number(isSeen(b)));
  }, [companions, personas, now, seen]);

  if (!stories.length) return null;
  const markSeen = (s: Story) => {
    const last = s.moments[s.moments.length - 1]!.id;
    const nextSeen = [...seen.filter((id) => id !== last), last].slice(-60);
    setSeen(nextSeen);
    localStorage.setItem(SEEN_KEY, JSON.stringify(nextSeen));
  };
  const current = open === null ? null : stories[open];

  return <section className="story-tray" aria-label={t("Khoảnh khắc hôm nay", "Today's moments")}>
    {stories.map((s, i) => <StoryRing key={s.companion.id} story={s} seen={seen.includes(s.moments[s.moments.length - 1]!.id)} onOpen={() => setOpen(i)} />)}
    {current && <StoryViewer key={current.companion.id} story={current} onClose={() => { markSeen(current); setOpen(null); }}
      onDone={() => { markSeen(current); setOpen(open !== null && open < stories.length - 1 ? open + 1 : null); }} />}
  </section>;
}
