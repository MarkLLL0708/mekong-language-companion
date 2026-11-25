import { useEffect, useMemo, useRef, useState } from "react";
import { Flame, Share2, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { useLang } from "./Language";
import { useMediaUrl, usePublishedPersonas, type PersonaRow } from "@/lib/tangpt-personas";
import { dramaTurn } from "@/lib/drama.functions";
import {
  ACTION_CARDS, ENDINGS, MAX_CAST, MIN_CAST, PRESET_RUMORS, PRESET_TOPICS, REACTIONS,
  isFinale, nextHeat, pickCrasher, pickSpeakers, redFlagScore, shouldCrash,
  type ActionId, type CastMember, type DramaLine, type DramaRole,
} from "@/lib/drama";

type Phase = "lobby" | "room" | "ended";
type Line = DramaLine & { id: number; me?: boolean; system?: boolean };
let seq = 0;

const toMember = (p: PersonaRow): CastMember => ({ slug: p.slug, name: p.name, gender: p.persona_gender, personality: p.personality, city: p.city });

function Face({ p, size = 40 }: { p?: PersonaRow | undefined; size?: number }) {
  const url = useMediaUrl(p?.vidu_avatar_image_url || p?.gallery_urls[0] || "");
  return url ? <img src={url} alt={p?.name ?? ""} className="drama-face" style={{ width: size, height: size }} />
    : <span className="drama-face drama-face-ph" style={{ width: size, height: size }}>{p?.name[0] ?? "?"}</span>;
}

export function DramaRoom() {
  const { lang, t } = useLang();
  const all = usePublishedPersonas();
  const people = useMemo(() => all ?? [], [all]);
  const turn = useServerFn(dramaTurn);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [picked, setPicked] = useState<string[]>([]);
  const [role, setRole] = useState<DramaRole>("girlfriend");
  const [topic, setTopic] = useState<string>(PRESET_TOPICS[0].vi);
  const [rumor, setRumor] = useState<string>(PRESET_RUMORS[0].vi);
  const [lines, setLines] = useState<Line[]>([]);
  const [heat, setHeat] = useState(10);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [crasher, setCrasher] = useState<CastMember | null>(null);
  const [crashed, setCrashed] = useState(false);
  const [secret, setSecret] = useState("");
  const [floaters, setFloaters] = useState<{ id: number; e: string; x: number }[]>([]);
  const [shake, setShake] = useState(false);
  const [ending, setEnding] = useState("");
  const feed = useRef<HTMLDivElement>(null);

  const bySlug = useMemo(() => new Map(people.map((p) => [p.slug, p])), [people]);
  const byName = useMemo(() => new Map(people.map((p) => [p.name, p])), [people]);
  const cast = picked.map((s) => bySlug.get(s)).filter(Boolean) as PersonaRow[];
  const active = [...cast.map((c) => c.name), ...(crashed && crasher ? [crasher.name] : [])];

  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" }); }, [lines, busy]);

  const burst = (e: string, n = 6) => {
    const items = Array.from({ length: n }, () => ({ id: ++seq, e, x: 10 + Math.random() * 80 }));
    setFloaters((f) => [...f, ...items]);
    setTimeout(() => setFloaters((f) => f.filter((x) => !items.includes(x))), 2200);
  };

  const toggle = (slug: string) => setPicked((p) => p.includes(slug) ? p.filter((s) => s !== slug) : p.length >= MAX_CAST ? p : [...p, slug]);

  async function play(move: string, actionId: ActionId | null, target: string | null, finale = "") {
    if (busy) return;
    setBusy(true);
    if (move) setLines((l) => [...l, { id: ++seq, speaker: t("Bạn", "You"), text: move, me: true }]);
    const newHeat = finale ? heat : nextHeat(heat, actionId, !actionId && !!move);
    const crashNow = !finale && shouldCrash(newHeat, crashed, !!crasher);
    if (crashNow && crasher) {
      setLines((l) => [...l, { id: ++seq, speaker: "", text: t(`🔔 ${crasher.name} vừa vào nhóm chat mà không ai mời…`, `🔔 ${crasher.name} joined the chat uninvited…`), system: true }]);
      setShake(true); setTimeout(() => setShake(false), 600); burst("😱", 10);
    }
    const lastSpeakers = lines.filter((l) => !l.me && !l.system).slice(-2).map((l) => l.speaker);
    const speakers = finale ? active : pickSpeakers(active, lastSpeakers, target);
    const history = [...lines, ...(move ? [{ speaker: "Người dùng", text: move }] : [])].filter((l) => !("system" in l && l.system)).map((l) => ({ speaker: "me" in l && l.me ? "Người dùng" : l.speaker, text: l.text }));
    try {
      const res = await turn({ data: {
        cast: cast.map(toMember).concat(crashed && crasher ? [crasher] : []), speakers, topic, rumor, role, lang, heat: newHeat,
        history: history.slice(-20), userMove: move, crasher, crashNow, crasherSecret: secret, finale,
      } });
      if (!res.lines.length) toast.error(t("Cả nhóm im re… thử lại nhé", "Everyone went quiet… try again"));
      for (const [i, ln] of res.lines.entries()) {
        await new Promise((r) => setTimeout(r, i === 0 ? 200 : 900));
        setLines((l) => [...l, { ...ln, id: ++seq }]);
      }
      if (newHeat >= 60) burst(newHeat >= 85 ? "🔥" : "🚩", 4);
      if (crashNow) setCrashed(true);
      setHeat(newHeat);
      const r = round + 1;
      setRound(r);
      if (finale) { setEnding(finale); setPhase("ended"); }
    } catch {
      toast.error(t("Không gửi được, thử lại nhé", "Couldn't send, try again"));
    } finally { setBusy(false); }
  }

  function start() {
    const c = pickCrasher(people.map(toMember), cast.map(toMember));
    setCrasher(c);
    const victim = cast[Math.floor(Math.random() * cast.length)]!;
    setSecret(c ? t(`${c.name} và ${victim.name} đang lén lút qua lại sau lưng mọi người`, `${c.name} and ${victim.name} are secretly seeing each other`) : "");
    setLines([]); setHeat(10); setRound(0); setCrashed(false); setEnding(""); setPhase("room");
    setTimeout(() => void play("", null, null), 50);
  }

  const showFinale = isFinale(round, heat) && phase === "room";

  if (phase === "lobby") return <div className="drama-lobby">
    <h1><Flame aria-hidden /> {t("Phòng Hóng Biến", "Drama Room")}</h1>
    <p className="drama-sub">{t("Chọn 2–5 người, ném chủ đề và tin đồn vào, rồi ngồi xem họ cãi nhau giành bạn. Coi chừng có người lạ nhảy vào…", "Pick 2–5 people, drop a topic and a rumor, and watch them fight over you. Someone uninvited might crash in…")}</p>
    <h2>{t("Chọn dàn cast", "Pick your cast")} <small>{picked.length}/{MAX_CAST}</small></h2>
    <div className="drama-pick">{all === null ? <p className="drama-loading">{t("Đang mời mọi người vào phòng…", "Getting everyone in the room…")}</p> : people.map((p) => <button key={p.slug} type="button" aria-pressed={picked.includes(p.slug)} onClick={() => toggle(p.slug)} className="drama-pick-item"><Face p={p} size={56} /><span>{p.name}</span></button>)}</div>
    <h2>{t("Vai của bạn", "Your role")}</h2>
    <div className="drama-chips">
      <button type="button" aria-pressed={role === "girlfriend"} onClick={() => setRole("girlfriend")}>💘 {t("Người được tranh giành", "The one they fight over")}</button>
      <button type="button" aria-pressed={role === "detective"} onClick={() => setRole("detective")}>🔍 {t("Thám tử hóng biến", "Gossip detective")}</button>
    </div>
    <h2>{t("Chủ đề", "Topic")}</h2>
    <div className="drama-chips">{PRESET_TOPICS.map((p) => <button key={p.id} type="button" aria-pressed={topic === p[lang]} onClick={() => setTopic(p[lang])}>{p[lang]}</button>)}</div>
    <input className="drama-input" value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} aria-label={t("Chủ đề tự viết", "Custom topic")} />
    <h2>{t("Tin đồn mở màn", "Opening rumor")}</h2>
    <div className="drama-chips">{PRESET_RUMORS.map((p) => <button key={p.id} type="button" aria-pressed={rumor === p[lang]} onClick={() => setRumor(p[lang])}>{p[lang]}</button>)}</div>
    <input className="drama-input" value={rumor} maxLength={200} onChange={(e) => setRumor(e.target.value)} aria-label={t("Tin đồn tự viết", "Custom rumor")} />
    <Button size="lg" className="drama-start" disabled={picked.length < MIN_CAST || !topic.trim()} onClick={start}><Sparkles aria-hidden /> {t("Bắt đầu drama", "Start the drama")}</Button>
  </div>;

  const crasherRow = crasher ? bySlug.get(crasher.slug) : undefined;
  return <div className={`drama-room ${shake ? "drama-shake" : ""}`}>
    <header className="drama-head">
      <div className="drama-stack">{cast.map((c) => <Face key={c.slug} p={c} size={34} />)}{crashed && <Face p={crasherRow} size={34} />}</div>
      <div className="drama-heat" role="meter" aria-valuenow={heat} aria-valuemin={0} aria-valuemax={100} aria-label={t("Độ nóng", "Heat")}>
        <span style={{ width: `${heat}%` }} /><em>🔥 {heat}</em>
      </div>
      <button type="button" className="drama-x" aria-label={t("Rời phòng", "Leave room")} onClick={() => setPhase("lobby")}><X /></button>
    </header>
    <div className="drama-floaters" aria-hidden>{floaters.map((f) => <span key={f.id} style={{ left: `${f.x}%` }}>{f.e}</span>)}</div>
    <div className="drama-feed" ref={feed} aria-live="polite">
      <div className="drama-topic">☕ {topic}<br /><small>{rumor}</small></div>
      {lines.map((l) => l.system ? <div key={l.id} className="drama-system">{l.text}</div>
        : <div key={l.id} className={`drama-msg ${l.me ? "me" : ""}`}>
          {!l.me && <Face p={byName.get(l.speaker)} size={32} />}
          <div><strong>{l.speaker}</strong><p>{l.text}</p></div>
        </div>)}
      {busy && <div className="drama-typing">{t("Đang có người gõ…", "Someone is typing…")}</div>}
    </div>
    {phase === "ended" ? <ShareCard t={t} cast={active} ending={ending} heat={heat} crashed={crashed} lines={lines} topic={topic} onAgain={() => setPhase("lobby")} />
      : <footer className="drama-foot">
        <div className="drama-react">{REACTIONS.map((e) => <button key={e} type="button" aria-label={e} onClick={() => burst(e)}>{e}</button>)}</div>
        {showFinale ? <div className="drama-cards">{ENDINGS[role].map((e) => <button key={e.id} type="button" disabled={busy} onClick={() => void play("", null, null, e[lang])}>{e.emoji} {e[lang]}</button>)}</div>
          : <div className="drama-cards">{ACTION_CARDS.map((a) => <button key={a.id} type="button" disabled={busy} onClick={() => {
            const target = active[Math.floor(Math.random() * active.length)] ?? null;
            void play(a.id === "side" && target ? `${a[lang]} ${target}` : a.id === "explain" && target ? `${target}, ${a[lang]}` : a[lang], a.id, target);
          }}>{a.emoji} {a[lang]}</button>)}</div>}
        <form className="drama-compose" onSubmit={(e) => { e.preventDefault(); const v = draft.trim(); if (!v) return; setDraft(""); const target = active.find((n) => v.toLowerCase().includes(n.toLowerCase())) ?? null; void play(v, null, target); }}>
          <input value={draft} maxLength={300} onChange={(e) => setDraft(e.target.value)} placeholder={t("Chen vào: “Cái gì?!”", "Butt in: “WHAT?!”")} aria-label={t("Tin nhắn", "Message")} />
          <button type="submit" disabled={busy || !draft.trim()} aria-label={t("Gửi", "Send")}><Send /></button>
        </form>
      </footer>}
  </div>;
}

function ShareCard({ t, cast, ending, heat, crashed, lines, topic, onAgain }: { t: (vi: string, en: string) => string; cast: string[]; ending: string; heat: number; crashed: boolean; lines: Line[]; topic: string; onAgain: () => void }) {
  const quote = [...lines].filter((l) => !l.me && !l.system).sort((a, b) => b.text.length - a.text.length)[0];
  const score = redFlagScore(heat, crashed);
  const headline = `${cast.join(" vs ")} — ${ending}`;
  async function share() {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 1080, 1350); grad.addColorStop(0, "#1a0b12"); grad.addColorStop(1, "#3a0d1c");
    g.fillStyle = grad; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = "#ff3d6e"; g.font = "bold 56px sans-serif"; g.fillText("☕ TÁN-SCANDAL", 80, 160);
    g.fillStyle = "#fff"; g.font = "bold 64px sans-serif";
    wrap(g, headline.toUpperCase(), 80, 290, 920, 78);
    g.font = "36px sans-serif"; g.fillStyle = "#f5c9d4"; wrap(g, topic, 80, 620, 920, 46);
    if (quote) { g.font = "italic 44px sans-serif"; g.fillStyle = "#fff"; wrap(g, `“${quote.text}” — ${quote.speaker}`, 80, 800, 920, 58); }
    g.font = "bold 52px sans-serif"; g.fillStyle = "#ffcc33"; g.fillText(`🚩 Red flag ${score}/10`, 80, 1220);
    g.font = "32px sans-serif"; g.fillStyle = "#aaa"; g.fillText("tangpt.lovable.app", 80, 1290);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    const file = new File([blob], "tan-scandal.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Tán-Scandal" }).catch(() => {}); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tan-scandal.png"; a.click();
  }
  return <div className="drama-end">
    <div className="drama-card">
      <span className="drama-card-tag">☕ {t("TIN NÓNG", "BREAKING TEA")}</span>
      <h3>{headline}</h3>
      {quote && <blockquote>“{quote.text}” <cite>— {quote.speaker}</cite></blockquote>}
      <p className="drama-score">🚩 Red flag {score}/10</p>
    </div>
    <div className="drama-end-actions">
      <Button onClick={() => void share()}><Share2 aria-hidden /> {t("Chia sẻ", "Share")}</Button>
      <Button variant="outline" onClick={onAgain}>{t("Drama mới", "New drama")}</Button>
    </div>
  </div>;
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = ""; let yy = y;
  for (const w of text.split(" ")) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > max && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = test;
  }
  if (line) g.fillText(line, x, yy);
}
