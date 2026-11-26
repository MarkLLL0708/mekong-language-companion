import { PAYWALL_OFF } from "@/lib/test-mode";
import type React from "react";
import { MAX_ROUNDS } from "@/lib/drama";
import { beatNarration, openingNarration, suspicionMood, watchUrl, type Narration } from "@/lib/drama-narrator";
import { DramaTurnControl, dramaSecondsLeft, waitForDramaMessage } from "@/lib/drama-turn-control";
import { useEffect, useMemo, useRef, useState } from "react";
import { PANIC_SECONDS, needsPanic, rankOutcome, rollWildcard, suspicionAfter, userSuspicionAfter, type Outcome } from "@/lib/drama-intensity";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Copy, Crown, Eye, Flame, UserPlus, Lock, Play, Share2, Send, Sparkles, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { useLang } from "./Language";
import { useMediaUrl, usePublishedPersonas, type PersonaRow } from "@/lib/tangpt-personas";
import { dramaTurn, listHallOfFame, publishDramaRoom, startDramaRoom, unlockDramaRoom, voteDramaRoom } from "@/lib/drama.functions";
import { getGiftWallet } from "@/lib/call-gifts.functions";
import { voiceTts } from "@/lib/voice.functions";
import { useProfile } from "@/lib/tangpt-profile";
import {
  CHAOS_CARDS, FREE_LINE_LIMIT, REACTIONS, ROOM_UNLOCK_CREDITS, SCENARIOS, SEAT_ENDINGS, SEAT_MOVES,
  canAct, castLimits, castPool, isFinale, nextHeat, pickCrasher, pickSpeakers, redFlagScore, shouldCrash, shouldPoll,
  SCENARIO_PROOF, type ScenarioProof, type ActionId, type CastMember, type DatingPref, type HotSeat, type RichLine, type EvidenceKind, type RoomAccess,
} from "@/lib/drama";

type Phase = "lobby" | "room" | "ended";
type Line = Partial<RichLine> & { speaker: string; text: string; id: number; me?: boolean; spec?: string; system?: boolean; narr?: Narration; event?: { icon: string; title: string; sub?: string; face?: string }; burn?: boolean; wild?: { kind: EvidenceKind; caption: string } };
type Poll = { a: string; b: string; pick?: string; until: number };
let seq = 0;

const toMember = (p: PersonaRow): CastMember => ({ slug: p.slug, name: p.name, gender: p.persona_gender, personality: p.personality, city: p.city });

function Face({ p, size = 40 }: { p?: PersonaRow | undefined; size?: number }) {
  const url = useMediaUrl(p?.vidu_avatar_image_url || p?.gallery_urls[0] || "");
  return url ? <img src={url} alt={p?.name ?? ""} className="drama-face" style={{ width: size, height: size }} />
    : <span className="drama-face drama-face-ph" style={{ width: size, height: size }}>{p?.name[0] ?? "?"}</span>;
}

let playing: HTMLAudioElement | null = null;
function VoiceBurn({ text, p }: { text: string; p?: PersonaRow | undefined }) {
  const { t } = useLang();
  const synth = useServerFn(voiceTts);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  async function go() {
    if (state === "playing") { playing?.pause(); setState("idle"); return; }
    setState("loading");
    try {
      const res = await synth({ data: { text, persona_gender: (p?.persona_gender as "female") ?? "female", region: (p?.region as "south") ?? "south" } });
      const bin = atob(res.audio_base64); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const audio = new Audio(URL.createObjectURL(new Blob([bytes], { type: res.content_type })));
      playing?.pause(); playing = audio;
      audio.onended = () => setState("idle"); audio.onpause = () => setState("idle");
      await audio.play(); setState("playing");
    } catch { setState("idle"); toast.error(t("Không phát được ghi âm", "Couldn't play the voice note")); }
  }
  return <button type="button" className="drama-burn" onClick={() => void go()} aria-label={t("Nghe ghi âm", "Play voice burn")}>
    <Play aria-hidden className={state === "loading" ? "animate-pulse" : ""} /> <span className="drama-burn-wave" aria-hidden />
    <small>{state === "playing" ? t("Đang phát…", "Playing…") : t("Ghi âm", "Voice")}</small>
  </button>;
}

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
const fakeCode = (seed: string, prefix: string) => `${prefix}-${String(Math.abs([...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 90000 + 10000)}`;

export function ProofCard({ kind, caption, who, locked = false, detail }: { kind: EvidenceKind; caption: string; who?: string | undefined; locked?: boolean; detail?: ScenarioProof }) {
  const { lang, t } = useLang();
  const li = lang === "en" ? 1 : 0;
  const [zoom, setZoom] = useState(false);
  const time = detail?.time ?? (caption.match(/\d{1,2}[:h]\d{2}/i)?.[0]?.replace("h", ":")) ?? "02:14";
  const venue = detail?.venue ?? caption.split(/[,·—-]/)[0]!.trim().slice(0, 40);
  const items = detail?.items ?? [];
  const total = items.length ? Math.round(items.reduce((n, i) => n + i.price, 0) * (kind === "bill" ? 1.08 : 1)) : kind === "bill" ? 1015000 : kind === "bank" ? 2480000 : 86000;
  const code = fakeCode(caption, kind === "grab" ? "GRB" : kind === "bill" ? "HD" : "FT");
  const body = <span className={`proof-body ${locked ? "blurred" : ""}`}>
    {kind === "grab" && <>
      <span className="proof-grab-top"><b>Grab</b><small>{t("Hóa đơn điện tử", "E-receipt")} · {code}</small></span>
      <span className="proof-route">
        <span className="proof-row"><i className="dot green" /><span><small>{t("Điểm đón", "Pickup")}</small>{t("Vị trí hiện tại", "Current location")}</span><em>{time}</em></span>
        <span className="proof-row strong"><i className="dot red" /><span><small>{t("Điểm đến", "Drop-off")}</small>{detail?.venue ?? caption}</span></span>
      </span>
      {items.map((i, k) => <span key={k} className="proof-row"><span>{i.name[li]}</span></span>)}
      <span className="proof-row total"><span>{t("Tổng · MoMo", "Total · MoMo")}</span><b>{vnd(total)}</b></span></>}
    {kind === "bill" && <span className="proof-thermal">
      <span className="proof-bill-venue">{venue}</span>
      <span className="proof-bill-meta"><span>{t("Số HĐ", "Bill")}: #{code}</span><span>{t("Bàn 02 · 2 khách", "Table 02 · 2 guests")}</span></span>
      <span className="proof-bill-meta"><span>{t("Giờ in", "Printed")}: {time}</span><span>{t("Thu ngân: Thảo", "Cashier: Thao")}</span></span>
      <span className="proof-bill-rule" />
      {(items.length ? items : [{ name: [caption, caption] as [string, string], price: total }]).map((i, k) => <span key={k} className="proof-bill-line"><span>{i.name[li]}</span><span>{vnd(i.price)}</span></span>)}
      <span className="proof-bill-rule" />
      <span className="proof-bill-line strong"><span>{t("TỔNG (gồm VAT 8%)", "TOTAL (incl. 8% VAT)")}</span><span>{vnd(total)}</span></span>
      <span className="proof-bill-line"><span>{t("Thẻ Visa", "Visa card")}</span><span>**** 4821</span></span>
      <span className="proof-stamp">{t("ĐÃ THANH TOÁN", "PAID")}<small>{time}</small></span>
      <span className="proof-bill-note">{detail ? detail.caption[li] : caption}</span>
    </span>}
    {kind === "bank" && <span className="proof-alert">
      <span className="proof-bank-top"><span className="proof-bank-logo" aria-hidden>VCB</span><b>Vietcombank</b><small>{time}</small></span>
      <span className="proof-bank-amt">-{vnd(total)}</span>
      <span className="proof-bank-line">{t("Thanh toán thẻ **** 4821 tại", "Card **** 4821 payment at")} <b>{detail?.venue ?? venue}</b></span>
      {items.map((i, k) => <span key={k} className="proof-bill-line"><span>{i.name[li]}</span><span>{vnd(i.price)}</span></span>)}
      <span className="proof-bill-note">{detail ? detail.caption[li] : caption}</span>
    </span>}
    {kind === "story" && <span className="proof-ig">
      <span className="proof-ig-bars" aria-hidden><i /><i /><i /></span>
      <span className="proof-ig-top"><span className="proof-ig-ring">{who?.[0] ?? "?"}</span><b>{(who ?? "story").toLowerCase().replace(/\s+/g, "")}</b><small>{time}</small><em>★ {t("Bạn thân", "Close Friends")}</em></span>
      <span className="proof-ig-photo"><span className="proof-ig-emoji" aria-hidden>🥂🌃</span>
        {venue && <span className="proof-ig-sticker">📍 {venue}</span>}
        <span className="proof-ig-caption">{detail ? detail.caption[li] : caption}</span></span>
      <span className="proof-ig-reply"><span>{t("Gửi tin nhắn…", "Send message…")}</span>♡ ➤</span>
    </span>}
    {kind === "voice" && <><span className="proof-call-top">🎙️ {t("Ghi âm bị lộ", "Leaked voice note")} <small>{time} · 00:38</small></span>
      <span className="proof-wave" aria-hidden>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ height: `${20 + ((i * 37) % 70)}%` }} />)}</span>
      <span className="proof-quote">“{detail ? detail.caption[li] : caption}”</span></>}
    {kind === "location" && <><span className="proof-map" aria-hidden><span className="proof-pin">📍</span></span>
      <span className="proof-row strong">{t("Vị trí trực tiếp", "Live location")} · {time}</span><span className="proof-row">{detail ? detail.caption[li] : caption}</span></>}
  </span>;
  return <button type="button" className={`proof proof-${kind} ${zoom ? "proof-zoom" : ""}`} onClick={() => !locked && setZoom((z) => !z)} aria-expanded={zoom} aria-label={t("Bằng chứng", "Evidence")}>
    <span className="proof-tag">🧾 {t("BẰNG CHỨNG", "EVIDENCE")}</span>
    {body}
    <small className="proof-hint">{locked ? <><Lock className="inline size-3" aria-hidden /> {t("Chỉ Nhân vật chính xem được", "Main Star only")}</> : zoom ? t("Chạm để thu nhỏ", "Tap to shrink") : t("🔍 Chạm để phóng to", "🔍 Tap to zoom in")}</small>
  </button>;
}

const WILD_KIND: Record<string, EvidenceKind | undefined> = { leak: "story", pocket: "voice", location: "location" };

export function DramaRoom() {
  const { lang, t } = useLang();
  const all = usePublishedPersonas();
  const people = useMemo(() => all ?? [], [all]);
  const turn = useServerFn(dramaTurn);
  const startRoom = useServerFn(startDramaRoom);
  const unlockRoom = useServerFn(unlockDramaRoom);
  const publish = useServerFn(publishDramaRoom);
  const wallet = useServerFn(getGiftWallet);
  const [tab, setTab] = useState<"new" | "hall">("new");
  const [phase, setPhase] = useState<Phase>("lobby");
  const [picked, setPicked] = useState<string[]>([]);
  const profile = useProfile();
  const [pref, setPref] = useState<DatingPref | null>(null);
  useEffect(() => { if (pref || !profile) return; if (profile.targetGender === "male" || profile.targetGender === "female") setPref(profile.targetGender); }, [profile, pref]);
  const [seat, setSeat] = useState<HotSeat>("them");
  const [scenarioId, setScenarioId] = useState<string>(SCENARIOS.them[0]!.id);
  const scenario = SCENARIOS[seat].find((x) => x.id === scenarioId) ?? SCENARIOS[seat][0]!;
  const li = lang === "en" ? 1 : 0;
  const topic = `${scenario.emoji} ${scenario.title[li]}`;
  const rumor = scenario.setup[li];
  const limits = castLimits(seat);
  const role = seat;
  const [lines, setLines] = useState<Line[]>([]);
  const [heat, setHeat] = useState(10);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [typingSpeaker, setTypingSpeaker] = useState("");
  const typingRef = useRef("");
  const turnControl = useRef(new DramaTurnControl());
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const [draft, setDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [crasher, setCrasher] = useState<CastMember | null>(null);
  const [crashed, setCrashed] = useState(false);
  const crashedRef = useRef(false);
  const [secret, setSecret] = useState("");
  const [floaters, setFloaters] = useState<{ id: number; e: string; x: number }[]>([]);
  const [shake, setShake] = useState(false);
  const [ending, setEnding] = useState("");
  const [roomId, setRoomId] = useState("");
  const [access, setAccess] = useState<RoomAccess>("free");
  const [unlocked, setUnlocked] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [tray, setTray] = useState<"actions" | "chaos">("actions");
  const [chaosUsed, setChaosUsed] = useState<string[]>([]);
  const [poll, setPoll] = useState<Poll | null>(null);
  const [polled, setPolled] = useState(false);
  const [published, setPublished] = useState(false);
  const [panicAt, setPanicAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [susp, setSusp] = useState<Record<string, number>>({});
  const [mySusp, setMySusp] = useState(30);
  const [wildUsed, setWildUsed] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const feed = useRef<HTMLDivElement>(null);
  const chanRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const pendingRef = useRef<{ name: string; text: string }[]>([]);
  const [watchers, setWatchers] = useState(0);
  const star = canAct(access, unlocked);

  const bySlug = useMemo(() => new Map(people.map((p) => [p.slug, p])), [people]);
  const byName = useMemo(() => new Map(people.map((p) => [p.name, p])), [people]);
  const cast = picked.map((s) => bySlug.get(s)).filter(Boolean) as PersonaRow[];
  const active = [...cast.map((c) => c.name), ...(crashed && crasher ? [crasher.name] : [])];
  const shown = lines.filter((l) => !l.me && !l.system).length;

  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" }); }, [lines, busy, typingSpeaker]);
  useEffect(() => () => turnControl.current.cancel(), []);
  useEffect(() => {
    if (phase !== "lobby") return;
    turnControl.current.cancel();
    typingRef.current = ""; setTypingSpeaker(""); setBusy(false);
  }, [phase]);
  useEffect(() => { if (paywall) void wallet().then((w) => setBalance(w.balance)).catch(() => setBalance(0)); }, [paywall, wallet]);
  useEffect(() => { if (!poll || poll.pick) return; const id = setTimeout(() => setPoll(null), Math.max(0, poll.until - Date.now())); return () => clearTimeout(id); }, [poll]);

  // Live spectators: friends join a broadcast channel; the host streams the chat and receives their comments.
  useEffect(() => {
    if (!roomId || phase === "lobby") return;
    const ch = supabase.channel(`drama-${roomId}`, { config: { broadcast: { self: false }, presence: { key: `host-${roomId}` } } });
    ch.on("broadcast", { event: "hello" }, () => { snapshot(); })
      .on("broadcast", { event: "comment" }, ({ payload }) => {
        const p = payload as { name?: string; text?: string; emoji?: string };
        if (p.emoji) { burst(String(p.emoji).slice(0, 4), 4); return; }
        const name = String(p.name ?? "").trim().slice(0, 24) || "Friend"; const text = String(p.text ?? "").trim().slice(0, 200);
        if (!text) return;
        pendingRef.current.push({ name, text }); setTick((n) => n + 1);
      })
      .on("presence", { event: "sync" }, () => setWatchers(Math.max(0, Object.keys(ch.presenceState()).length - 1)))
      .subscribe((st) => { if (st === "SUBSCRIBED") void ch.track({ host: true }); });
    chanRef.current = ch;
    return () => { chanRef.current = null; void supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, phase === "lobby"]);
  const snapshot = () => {
    const st = stateRef.current;
    void chanRef.current?.send({ type: "broadcast", event: "state", payload: st });
  };
  const [tick, setTick] = useState(0);
  const stateRef = useRef<unknown>(null);
  useEffect(() => {
    stateRef.current = { topic, heat, round, ended: phase === "ended", busy, cast: active, lines: lines.slice(-40).map(({ id, speaker, text, me, system, evidence, spec, narr, event }) => ({ id, speaker, text, me, system, evidence, spec, narr, event })) };
    snapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, heat, round, phase, busy]);
  useEffect(() => {
    if (busy || phase !== "room" || !pendingRef.current.length) return;
    const c = pendingRef.current.shift();
    if (!c) return;
    void play({ move: c.text, spectator: c.name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, busy, phase]);
  const inviteUrl = roomId && typeof window !== "undefined" ? watchUrl(window.location.origin, roomId) : "";
  const invite = async () => {
    if (!inviteUrl) return;
    try { await navigator.clipboard.writeText(inviteUrl); toast.success(t("Đã copy link! Gửi cho bạn bè — bấm vào là vào xem ngay", "Link copied! Send it to friends — one tap and they're in"), { description: inviteUrl }); }
    catch { window.prompt(t("Copy link này gửi bạn bè:", "Copy this link for your friends:"), inviteUrl); }
  };

  const burst = (e: string, n = 6) => {
    const items = Array.from({ length: n }, () => ({ id: ++seq, e, x: 10 + Math.random() * 80 }));
    setFloaters((f) => [...f, ...items]);
    setTimeout(() => setFloaters((f) => f.filter((x) => !items.includes(x))), 2200);
  };
  const toggle = (slug: string) => setPicked((p) => p.includes(slug) ? p.filter((s) => s !== slug) : p.length >= limits.max ? p : [...p, slug]);
  const pool = pref ? castPool(people.map((p) => ({ p, gender: p.persona_gender })), pref).map((x) => x.p) : [];
  const chooseSeat = (s: HotSeat) => { setSeat(s); setScenarioId(SCENARIOS[s][0]!.id); setPicked((p) => p.slice(0, castLimits(s).max)); };
  const choosePref = (g: DatingPref) => { setPref(g); setPicked([]); };

  async function play(opts: { move?: string; actionId?: ActionId | null; target?: string | null; finale?: string; chaos?: string; chaosHeat?: number; room?: string; free?: boolean; opening?: boolean; proof?: EvidenceKind; spectator?: string }) {
    const { move = "", actionId = null, target = null, finale = "", chaos = "" } = opts;
    const wantProof: EvidenceKind | null = opts.proof ?? (actionId === "receipts" && seat === "them" ? "bill" : null);
    const rid = opts.room ?? roomId;
    const priority = Boolean(move && !opts.spectator);
    if (!rid || (turnControl.current.running && !priority)) return;
    const interrupted = priority && turnControl.current.running;
    const interruptedSpeaker = interrupted ? typingRef.current : "";
    const signal = turnControl.current.begin();
    const current = () => turnControl.current.current(signal);
    const visibleLines = linesRef.current;
    setBusy(true);
    if ((move || actionId || chaos) && panicAt !== null) { const secs = (Date.now() - panicAt) / 1000; setMySusp((v) => userSuspicionAfter(v, secs)); if (secs <= 10) burst("🧊", 4); }
    setPanicAt(null);
    if (move) setLines((l) => [...l, opts.spectator ? { id: ++seq, speaker: `👀 ${opts.spectator}`, text: move, me: true, spec: opts.spectator } : { id: ++seq, speaker: t("Bạn", "You"), text: move, me: true }]);
    const isStar = opts.free === false ? false : star;
    const newHeat = finale ? heat : Math.min(100, nextHeat(heat, actionId, !actionId && !!move) + (opts.chaosHeat ?? 0));
    const crashNow = !finale && shouldCrash(newHeat, crashedRef.current || crashed, !!crasher, round);
    if (crashNow && crasher) {
      crashedRef.current = true;
      setCrashed(true);
      setLines((l) => [...l, { id: ++seq, speaker: "", text: t(`${crasher.name} vừa xông vào`, `${crasher.name} crashed the chat`), system: true, event: { icon: "🚪", title: t(`${crasher.name} xông vào!`, `${crasher.name} crashed in!`), sub: t("Không ai mời", "Uninvited"), face: crasher.name } }]);
      setShake(true); setTimeout(() => setShake(false), 600); burst("😱", 10);
    }
    const lastSpeakers = visibleLines.filter((l) => !l.me && !l.system).slice(-2).map((l) => l.speaker);
    const accused = seat === "them" ? cast[0]?.name ?? "" : "";
    const speakers = finale || opts.opening ? (opts.opening && seat === "them" ? [accused] : active) : pickSpeakers(active, lastSpeakers, target ?? (interruptedSpeaker || (seat === "them" && Math.random() < 0.6 ? accused : null)));
    const firstSpeaker = crashNow && crasher ? crasher.name : speakers[0] ?? cast[0]?.name ?? "";
    typingRef.current = firstSpeaker; setTypingSpeaker(firstSpeaker);
    const history = [...visibleLines, ...(move ? [{ id: 0, speaker: "Người dùng", text: move, me: true, spec: opts.spectator } as Line] : [])].filter((l) => !l.system).map((l) => ({ speaker: l.spec ? `Bạn của người dùng (${l.spec})` : l.me ? "Người dùng" : l.speaker, text: l.text.slice(0, 400) }));
    try {
      const res = await turn({ data: {
        room_id: rid, cast: cast.map(toMember).concat(crashed && crasher ? [crasher] : []), speakers, topic, rumor: SCENARIO_PROOF[scenario.id] ? `${rumor} ${t("Bằng chứng đã ghim trong nhóm", "Proof pinned in the chat")}: ${SCENARIO_PROOF[scenario.id]!.venue ?? ""} ${SCENARIO_PROOF[scenario.id]!.time} — ${SCENARIO_PROOF[scenario.id]!.caption[li]}`.slice(0, 500) : rumor, role, lang, heat: newHeat,
        history: history.slice(-20), userMove: move, chaos: wantProof ? `${chaos} BẮT BUỘC: tin nhắn đầu tiên kèm [${wantProof}: tên chỗ, giờ, chi tiết cụ thể].`.trim().slice(0, 200) : chaos, crasher, crashNow, crasherSecret: secret, finale,
        userGender: profile?.gender ?? "unspecified", accused, spectator: opts.spectator ?? "", opening: !!opts.opening,
        interrupted, interruptedSpeaker,
      }, signal });
      if (!current()) return;
      if (res.blocked) { setPaywall(true); return; }
      if (!res.lines.length) toast.error(t("Cả nhóm im re… thử lại nhé", "Everyone went quiet… try again"));
      // A "show the receipts" move must always produce a visible receipt, even if the AI forgot the tag.
      const shownLines = wantProof && res.lines.length && !res.lines.some((l) => l.evidence)
        ? res.lines.map((l, i) => i === 0 ? { ...l, evidence: { kind: wantProof, caption: l.text.slice(0, 100) } } : l) : res.lines;
      for (const [i, ln] of shownLines.entries()) {
        if (!current()) return;
        typingRef.current = ln.speaker; setTypingSpeaker(ln.speaker);
        if (!await waitForDramaMessage(i === 0 ? (interrupted ? 150 : 900) : 3200 + Math.min(1800, ln.text.length * 20), signal) || !current()) return;
        const burn = isStar && (ln.evidence?.kind === "voice" || !!finale || (crashNow && ln.speaker === crasher?.name) || (ln.lying && newHeat >= 60));
        setLines((l) => [...l, { ...ln, id: ++seq, burn }]);
        setSusp((m) => ({ ...m, [ln.speaker]: suspicionAfter(m[ln.speaker] ?? 30, ln) }));
        if (ln.lying) burst("🚨", 3);
      }
      if (!current()) return;
      if (shownLines.length && !finale) {
        const narr = beatNarration({ seat, lines: shownLines, round, heat: newHeat, ...(crashNow && crasher ? { crasher: crasher.name } : {}), lang, seed: seq + round });
        if (narr) { await waitForDramaMessage(1400, signal); if (!current()) return; setLines((l) => [...l, { id: ++seq, speaker: "", text: narr.text, system: true, narr }]); }
      }
      if (newHeat >= 60) burst(newHeat >= 85 ? "🔥" : "🚩", 4);
      if (crashNow) setCrashed(true);
      setHeat(newHeat);
      const r = round + 1; setRound(r);
      if (isStar && !finale && needsPanic(res.lines, newHeat)) setPanicAt(Date.now());
      const wc = !finale ? rollWildcard(r, wildUsed) : null;
      if (wc && isStar) {
        setWildUsed((u) => [...u, wc.id]);
        setTimeout(() => {
          if (!current()) return;
          setLines((l) => [...l, { id: ++seq, speaker: "", text: t(wc.vi, wc.en), system: true, event: { icon: wc.emoji, title: t("BIẾN BẤT NGỜ!", "PLOT TWIST!"), sub: t(wc.vi, wc.en) }, ...(WILD_KIND[wc.id] ? { wild: { kind: WILD_KIND[wc.id]!, caption: t(wc.vi, wc.en) } } : {}) }]);
          setShake(true); setTimeout(() => setShake(false), 600); burst(wc.emoji, 8);
          setPanicAt(null);
          void play({ chaos: wc.prompt, chaosHeat: wc.heat });
        }, 3500);
      }
      if (shouldPoll(r, polled) && active.length >= 2) {
        const [a, b] = [...active].sort(() => Math.random() - 0.5);
        if (a && b) { setPoll({ a, b, until: Date.now() + 8000 }); setPolled(true); }
      }
      if (finale) { const vals = Object.values(susp); setOutcome(rankOutcome(seat, mySusp, vals.length ? Math.max(...vals) : 0, newHeat)); setEnding(finale); setPhase("ended"); }
      if (!isStar && shown + res.lines.length >= FREE_LINE_LIMIT) setTimeout(() => { if (current()) setPaywall(true); }, 900);
    } catch {
      if (current()) toast.error(t("Không gửi được, thử lại nhé", "Couldn't send, try again"));
    } finally {
      if (current()) {
        turnControl.current.finish(signal);
        typingRef.current = ""; setTypingSpeaker(""); setBusy(false);
      }
    }
  }

  async function start() {
    const c = pickCrasher(people.map(toMember), cast.map(toMember));
    setCrasher(c);
    const victim = cast[0]!;
    const secrets: [string, string][] = !c ? [] : seat === "them" ? [
      [`${c.name} có ảnh ${victim.name} đúng lúc ${victim.name} nói đang bận — và người đi cùng không phải bạn`, `${c.name} has a photo of ${victim.name} at the exact time they claimed to be busy — with someone who isn't you`],
      [`${c.name} chính là người ${victim.name} gặp lén, và có cả tin nhắn chứng minh`, `${c.name} is the person ${victim.name} was secretly seeing — and has the texts to prove it`],
      [`${c.name} là bạn thân của ${victim.name}, biết hết lý do ${victim.name} vừa bịa ra là giả`, `${c.name} is ${victim.name}'s best friend and knows the excuse is completely made up`],
    ] : [
      [`${c.name} cũng đang được bạn hẹn hò bí mật — bạn bắt cá tới ba tay`, `${c.name} is ALSO secretly dating you — you were juggling three people`],
      [`${c.name} là bạn của bạn, có ảnh chụp màn hình bạn khoe đang hẹn hò cùng lúc nhiều người`, `${c.name} is your friend and has screenshots of you bragging about dating several people at once`],
      [`${c.name} biết bạn cũng từng nói dối y chang với người yêu cũ`, `${c.name} knows you pulled the exact same lie on your ex`],
    ];
    const pickS = secrets[Math.floor(Math.random() * secrets.length)];
    setSecret(pickS ? t(pickS[0], pickS[1]) : "");
    setPanicAt(null); setSusp({}); setMySusp(30); setWildUsed([]); setOutcome(null);
    setLines([]); setHeat(10); setRound(0); setCrashed(false); crashedRef.current = false; setEnding(""); setPoll(null); setPolled(false); setChaosUsed([]); setPublished(false); setPaywall(false);
    try {
      const room = await startRoom({ data: { topic, cast: cast.map((p) => p.name) } });
      setRoomId(room.room_id); setAccess(room.access); setUnlocked(room.unlocked); setPhase("room");
      { const narr = openingNarration(seat, cast[0]?.name ?? "", cast.map((p) => p.name), lang); setLines([{ id: ++seq, speaker: "", text: narr.text, system: true, narr }]); }
      if (room.access === "locked" && !PAYWALL_OFF) { setPaywall(true); return; }
      setTimeout(() => void play({ room: room.room_id, free: room.unlocked || PAYWALL_OFF, opening: true }), 50);
    } catch { toast.error(t("Vui lòng đăng nhập để vào phòng", "Please sign in to start a room")); }
  }

  // Free spectators: the drama keeps playing by itself until the 10-message cliffhanger.
  useEffect(() => {
    if (phase !== "room" || star || busy || paywall || !roomId || shown === 0 || shown >= FREE_LINE_LIMIT) return;
    const id = setTimeout(() => void play({}), 3600);
    return () => clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, star, busy, paywall, roomId, shown]);

  // Pressure cooker: tick while a countdown runs; silence counts as guilt.
  useEffect(() => {
    if (panicAt === null) return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() - panicAt >= PANIC_SECONDS * 1000) {
        clearInterval(id); setPanicAt(null); setMySusp((v) => userSuspicionAfter(v, null));
        setLines((l) => [...l, { id: ++seq, speaker: "", text: t("Im lặng = có tật", "Silence = guilty"), system: true, event: { icon: "⏰", title: t("Hết giờ!", "Too slow!"), sub: t("Im lặng = có tật", "Silence = guilty") } }]);
        burst("😤", 8);
        void play({ chaos: "Người dùng im lặng 30 giây không trả lời — cả nhóm coi đó là có tật giật mình, dồn ép dữ dội hơn.", chaosHeat: 15 });
      }
    }, 250);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panicAt]);
  const panicLeft = panicAt === null ? 0 : dramaSecondsLeft(panicAt, now, PANIC_SECONDS);

  async function unlock() {
    setBusy(true);
    try {
      const res = await unlockRoom({ data: { room_id: roomId } });
      if (!res.ok) { setBalance(res.balance ?? 0); toast(t("Chưa đủ xu — nạp 50.000đ để mở phòng", "Not enough credits — top up 50,000đ to unlock")); return; }
      setUnlocked(true); setAccess((a) => a === "pass" ? a : "paid"); setPaywall(false); burst("👑", 10);
      toast.success(t("Bạn giờ là Nhân vật chính! 👑", "You're the Main Star now! 👑"));
      if (!lines.length) setTimeout(() => void play({ free: true, opening: true }), 50);
    } catch { toast.error(t("Không mở khóa được, thử lại nhé", "Couldn't unlock, try again")); }
    finally { setBusy(false); }
  }

  const showFinale = isFinale(round, heat) && phase === "room" && star;
  const bpmLeader = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const l of lines) if (!l.me && !l.system && l.bpm) m.set(l.speaker, [...(m.get(l.speaker) ?? []), l.bpm]);
    return [...m.entries()].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length] as const).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  }, [lines]);

  if (phase === "lobby") return <div className="drama-lobby">
    <h1><Flame aria-hidden /> {t("Phòng Hóng Biến", "Drama Room")}</h1>
    <div className="drama-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={tab === "new"} onClick={() => setTab("new")}><Sparkles aria-hidden /> {t("Tạo drama", "New drama")}</button>
      <button type="button" role="tab" aria-selected={tab === "hall"} onClick={() => setTab("hall")}><Trophy aria-hidden /> {t("Bảng Bóc Phốt", "Hall of Fame")}</button>
    </div>
    {tab === "hall" ? <HallOfFame /> : <>
      <ol className="drama-steps" aria-label={t("Cách chơi", "How it works")}>
        <li><b>1</b>{t("Bạn hẹn hò ai", "Who you date")}</li>
        <li><b>2</b>{t("Ai bị bắt quả tang", "Who got caught")}</li>
        <li><b>3</b>{t("Bạn là nhân vật chính", "You're the main character")}</li>
      </ol>
      <p className="drama-plan">{t(`Miễn phí: 1 phòng/ngày, xem ${FREE_LINE_LIMIT} tin đầu. Nhân vật chính (${ROOM_UNLOCK_CREDITS} xu/phòng hoặc gói tháng) được trả lời, tung thẻ hỗn loạn và chọn cái kết.`, `Free: 1 room a day, watch the first ${FREE_LINE_LIMIT} messages. Main Star (${ROOM_UNLOCK_CREDITS} credits per room, or any monthly pass) can reply, play chaos cards and choose the ending.`)}</p>
      <h2>{t("1. Bạn đang hẹn hò với…", "1. You're dating…")}</h2>
      <div className="drama-chips">
        <button type="button" aria-pressed={pref === "female"} onClick={() => choosePref("female")}>💃 {t("Con gái", "Women")}</button>
        <button type="button" aria-pressed={pref === "male"} onClick={() => choosePref("male")}>🕺 {t("Con trai", "Men")}</button>
      </div>
      <h2>{t("2. Ai bị bắt quả tang?", "2. Who got caught?")}</h2>
      <div className="drama-chips">
        <button type="button" aria-pressed={seat === "them"} onClick={() => chooseSeat("them")}>🕵️ {t("Người yêu mình", "My partner")}</button>
        <button type="button" aria-pressed={seat === "me"} onClick={() => chooseSeat("me")}>🚨 {t("Chính mình!", "Me!")}</button>
        <button type="button" aria-pressed={seat === "watch"} onClick={() => chooseSeat("watch")}>🍿 {t("Chỉ hóng thôi", "Just watching")}</button>
      </div>
      <h2>{t("3. Chuyện gì đã xảy ra?", "3. What happened?")}</h2>
      <div className="drama-chips">{SCENARIOS[seat].map((x) => <button key={x.id} type="button" aria-pressed={scenarioId === x.id} onClick={() => setScenarioId(x.id)}>{x.emoji} {x.title[li]}</button>)}</div>
      <p className="drama-plan">{scenario.setup[li]}</p>
      <h2>{seat === "watch" ? t("4. Chọn 2–3 người đang cãi nhau", "4. Pick 2–3 people who are fighting") : seat === "them" ? t("4. Chọn người yêu bị bắt quả tang (+1 bạn thân nếu muốn)", "4. Pick your partner who got caught (+1 friend optional)") : t("4. Chọn 2–3 người yêu vừa phát hiện ra nhau", "4. Pick the 2–3 lovers who just found out")} <small>{picked.length}/{limits.max}</small></h2>
      {!pref ? <p className="drama-loading">{t("Chọn bước 1 trước nhé", "Choose step 1 first")}</p>
        : <div className="drama-pick">{all === null ? <p className="drama-loading">{t("Đang mời mọi người vào phòng…", "Getting everyone in the room…")}</p> : pool.map((p) => <button key={p.slug} type="button" aria-pressed={picked.includes(p.slug)} onClick={() => toggle(p.slug)} className="drama-pick-item"><Face p={p} size={56} /><span>{p.name}{seat === "them" && picked[0] === p.slug ? " 🚨" : ""}</span></button>)}</div>}
      <Button size="lg" className="drama-start" disabled={!pref || picked.length < limits.min} onClick={() => void start()}><Sparkles aria-hidden /> {t("Bắt đầu drama", "Start the drama")}</Button>
    </>}
  </div>;

  const crasherRow = crasher ? bySlug.get(crasher.slug) : undefined;
  return <RoomFocus><div className={`drama-room ${shake ? "drama-shake" : ""}`}>
    <header className="drama-head">
      <div className="drama-stack">{cast.map((c) => <Face key={c.slug} p={c} size={34} />)}{crashed && <Face p={crasherRow} size={34} />}</div>
      <div className="drama-heat" data-tier={heat >= 75 ? "hot" : heat >= 45 ? "warm" : "cool"} role="meter" aria-valuenow={heat} aria-valuemin={0} aria-valuemax={100} aria-label={t("Độ nóng", "Heat")}>
        <span style={{ width: `${heat}%` }} /><em>{t("Chương", "Chapter")} {Math.min(round + 1, MAX_ROUNDS)}/{MAX_ROUNDS} {"🔥".repeat(heat >= 75 ? 3 : heat >= 45 ? 2 : 1)}</em>
      </div>
      {star ? <span className="drama-badge star"><Crown aria-hidden /> {t("Chính", "Star")}</span>
        : <span className="drama-badge drama-peek" role="meter" aria-valuenow={Math.min(shown, FREE_LINE_LIMIT)} aria-valuemin={0} aria-valuemax={FREE_LINE_LIMIT} aria-label={t("Phần xem thử", "Free preview")}>👀<span className="drama-peek-dots" aria-hidden>{Array.from({ length: 5 }, (_, i) => <i key={i} data-on={shown < (i + 1) * (FREE_LINE_LIMIT / 5) ? "1" : "0"} />)}</span></span>}
      <button type="button" className="drama-x" aria-label={t("Rời phòng", "Leave room")} onClick={() => setPhase("lobby")}><X /></button>
    </header>
    {star && <div className="drama-meters" aria-label={t("Đồng hồ nghi ngờ", "Suspicion meters")}>
      {[...(seat === "me" ? [[t("Bạn", "You"), mySusp] as const] : []), ...active.map((n) => [n, susp[n] ?? 30] as const)].map(([n, v]) =>
        <div key={n} className="drama-mood" data-mood={suspicionMood(v)} role="meter" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={`${n} ${t("nghi ngờ", "suspicion")}`}>
          <Face p={byName.get(n)} size={30} /><b>{n}</b><span aria-hidden>{({ calm: "😇", sweaty: "😰", busted: "🤥" } as const)[suspicionMood(v)]}</span>
        </div>)}
    </div>}
    <div className="drama-floaters" aria-hidden>{floaters.map((f) => <span key={f.id} style={{ left: `${f.x}%` }}>{f.e}</span>)}</div>
    <div className={`drama-feed ${paywall && !star ? "drama-feed-locked" : ""}`} ref={feed} aria-live="polite">
      <div className="drama-topic">☕ {topic}</div>
      {SCENARIO_PROOF[scenario.id] && <div className="drama-system-wrap drama-pinned"><div className="drama-system">📌 {t("Bằng chứng khiến mọi chuyện bắt đầu", "The proof that started it all")}</div><ProofCard kind={SCENARIO_PROOF[scenario.id]!.kind} caption={SCENARIO_PROOF[scenario.id]!.caption[li]} detail={SCENARIO_PROOF[scenario.id]!} who={cast[0]?.name} /></div>}
      {lines.map((l) => l.narr ? <NarrCard key={l.id} n={l.narr} />
        : l.system ? <div key={l.id} className="drama-system-wrap">{l.event ? <EventCard e={l.event} p={l.event.face ? byName.get(l.event.face) : undefined} /> : <div className="drama-system">{l.text}</div>}{l.wild && <ProofCard kind={l.wild.kind} caption={l.wild.caption} />}</div>
        : <div key={l.id} className={`drama-msg ${l.me ? "me" : ""}`}>
          {!l.me && <Face p={byName.get(l.speaker)} size={38} />}
          <div>
            <strong>{l.speaker}</strong>
            {l.lying && <span className="drama-stamp">{t("XẠO!", "LYING!")}</span>}
            <p>{l.text}</p>
            {l.evidence && <ProofCard kind={l.evidence.kind} caption={l.evidence.caption} who={l.speaker} locked={!star} />}
            {l.burn && <VoiceBurn text={l.evidence?.kind === "voice" ? l.evidence.caption : l.text} p={byName.get(l.speaker)} />}
          </div>
        </div>)}
      {busy && typingSpeaker && <div className="drama-typing" role="status">
        <Face p={byName.get(typingSpeaker)} size={38} />
        <div className="drama-typing-bubble"><span>{t(`${typingSpeaker} đang gõ…`, `${typingSpeaker} is typing…`)}</span><span className="drama-typing-dots" aria-hidden><i /><i /><i /></span></div>
      </div>}
    </div>
    {poll && <div className="drama-poll" role="dialog" aria-label={t("Bình chọn nhanh", "Quick poll")}>
      {poll.pick ? <p>{t("Máy đo nhịp tim nói:", "Lie detector says:")} <b>{bpmLeader || poll.pick}</b> {bpmLeader === poll.pick ? t("— bạn đoán đúng! 🎯", "— you called it! 🎯") : t("— bất ngờ chưa 😏", "— plot twist 😏")}
        <button type="button" onClick={() => setPoll(null)} aria-label={t("Đóng", "Close")}><X /></button></p>
        : <><p>🕵️ {t("Ai đang xạo nhiều nhất?", "Who's lying the most?")}</p>
          <div>{[poll.a, poll.b].map((n) => <button key={n} type="button" onClick={() => setPoll({ ...poll, pick: n })}>{n}</button>)}</div>
          <span className="drama-poll-timer" style={{ animationDuration: `${Math.max(0, poll.until - Date.now())}ms` }} /></>}
    </div>}
    {phase === "ended" ? <>{outcome && <div className="drama-outcome">{outcome.emoji} {t(outcome.vi, outcome.en)}</div>}<ShareCard t={t} cast={active} faces={[...cast.map((c) => bySlug.get(c.slug)), ...(crashed && crasher ? [bySlug.get(crasher.slug)] : [])]} ending={ending} heat={heat} crashed={crashed} lines={lines} topic={topic} published={published}
        onPublish={async (headline, quote) => { const r = await publish({ data: { room_id: roomId, headline, quote, ending, heat } }); if (r.ok) { setPublished(true); toast.success(t("Đã đăng lên Bảng Bóc Phốt", "Posted to the Hall of Fame")); } }}
        onAgain={() => { setPhase("lobby"); setTab("hall"); }} /></>
      : <footer className="drama-foot">
        {panicAt !== null && star && <div className={`drama-panic-pop ${panicLeft <= 10 ? "urgent" : ""}`} role="timer" aria-live="off" aria-label={t("Trả lời ngay trước khi dây cháy hết", "Answer before the fuse burns out")}
          style={{ ["--fuse" as string]: `${(panicLeft / PANIC_SECONDS) * 360}deg` }}>
          <span aria-hidden>{panicLeft > PANIC_SECONDS - 10 ? "😇" : panicLeft > 10 ? "😰" : "🤥"}</span><b aria-hidden>🧨</b>
        </div>}
        <button type="button" className="drama-invite" onClick={() => void invite()} disabled={!inviteUrl}>
          <UserPlus aria-hidden /><span><b>{t("Mời bạn bè vào hóng", "Invite friends to watch")}</b><small>{t("Bấm để copy link · bạn bè bấm là vào ngay", "Tap to copy link · friends join in one tap")}</small></span>
          {watchers > 0 ? <em><Eye aria-hidden />{watchers}</em> : <Copy aria-hidden />}
        </button>
        {emojiOpen && <div className="drama-react">{REACTIONS.map((e) => <button key={e} type="button" aria-label={e} onClick={() => burst(e)}>{e}</button>)}</div>}
        {!star ? <><button type="button" className="drama-emoji-toggle solo" aria-label={t("Thả cảm xúc", "React")} aria-expanded={emojiOpen} onClick={() => setEmojiOpen((o) => !o)}>😂</button><button type="button" className="drama-lockbar" onClick={() => setPaywall(true)}><Lock aria-hidden /> {t("Chỉ Nhân vật chính mới được chen vào — Mở khóa", "Only the Main Star can butt in — Unlock")}</button></>
          : showFinale ? <div className="drama-cards">{SEAT_ENDINGS[seat].map((e) => <button key={e.id} type="button" disabled={busy} onClick={() => void play({ finale: e[lang] })}>{e.emoji} {e[lang]}</button>)}</div>
          : <>
            <div className="drama-tray-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tray === "actions"} onClick={() => setTray("actions")}>{t("Hành động", "Moves")}</button>
              <button type="button" role="tab" aria-selected={tray === "chaos"} onClick={() => setTray("chaos")}>🃏 {t("Thẻ hỗn loạn", "Chaos cards")} <small>{CHAOS_CARDS.length - chaosUsed.length}</small></button>
            </div>
            {tray === "actions" ? <div className="drama-cards">{SEAT_MOVES[seat].map((a) => <button key={a.id} type="button" onClick={() => {
                const target = active[Math.floor(Math.random() * active.length)] ?? null;
                void play({ move: a.id === "side" && target ? `${a[lang]} ${target}` : a[lang], actionId: a.id, target: seat === "them" ? cast[0]?.name ?? target : target });
              }}>{a.emoji} {a[lang]}</button>)}</div>
              : <div className="drama-cards chaos">{CHAOS_CARDS.map((c) => <button key={c.id} type="button" disabled={busy || chaosUsed.includes(c.id)} onClick={() => {
                const target = active[Math.floor(Math.random() * active.length)] ?? null;
                setChaosUsed((u) => [...u, c.id]); burst(c.emoji, 8);
                setLines((l) => [...l, { id: ++seq, speaker: "", text: c[lang], system: true, event: { icon: c.emoji, title: c[lang], ...(target ? { sub: `→ ${target}`, face: target } : {}) } }]);
                void play({ chaos: `${c.prompt}${target ? ` (nhắm vào ${target})` : ""}`, chaosHeat: c.heat, target, ...(c.id === "bank" ? { proof: "bank" as const } : {}) });
              }}>{c.emoji} {c[lang]}</button>)}</div>}
          </>}
        {star && <form className="drama-compose" onSubmit={(e) => { e.preventDefault(); const v = draft.trim(); if (!v) return; setDraft(""); const target = active.find((n) => v.toLowerCase().includes(n.toLowerCase())) ?? null; void play({ move: v, target }); }}>
          <Button type="button" variant="ghost" className="drama-emoji-toggle" aria-label={t("Thả cảm xúc", "React")} aria-expanded={emojiOpen} onClick={() => setEmojiOpen((o) => !o)}>😂</Button>
          <textarea rows={2} value={draft} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} maxLength={300} onChange={(e) => setDraft(e.target.value)} placeholder={seat === "me" ? t("Giải thích đi…", "Explain yourself…") : t("“Bạn đang nói dối!”", "“You're lying!”")} aria-label={t("Tin nhắn", "Message")} />
          <Button type="submit" size="icon" disabled={!draft.trim()} aria-label={t("Gửi", "Send")}><Send /></Button>
        </form>}
      </footer>}
    {paywall && !star && <div className="drama-paywall" role="dialog" aria-modal="true" aria-labelledby="pw-title">
      <div className="drama-paywall-card">
        <button type="button" className="drama-x" onClick={() => setPaywall(false)} aria-label={t("Đóng", "Close")}><X /></button>
        <span className="drama-card-tag">🔥 {access === "locked" ? t("HẾT VÉ HÔM NAY", "TODAY'S FREE TICKET USED") : t("BIẾN CĂNG ĐANG ĐẾN", "IT'S ABOUT TO BLOW UP")}</span>
        <h2 id="pw-title">{access === "locked" ? t("Bạn đã xem phòng miễn phí hôm nay", "You've used today's free room") : t("Ai đó sắp tung bằng chứng…", "Someone's about to drop the receipts…")}</h2>
        <p>{t("Chỉ Nhân vật chính mới được:", "Only the Main Star can:")}</p>
        <ul>
          <li>💬 {t("Chen vào chat, vạch mặt kẻ nói dối", "Butt in and call out the liar")}</li>
          <li>🃏 {t("Tung thẻ hỗn loạn & xem bằng chứng", "Play chaos cards & open the receipts")}</li>
          <li>🔊 {t("Nghe ghi âm cà khịa, đón kẻ phá đám", "Hear voice burns & the surprise crasher")}</li>
          <li>🏆 {t("Chọn cái kết & đăng báo Scandal", "Choose the ending & post the scandal card")}</li>
        </ul>
        {balance !== null && balance < ROOM_UNLOCK_CREDITS
          ? <Button asChild size="lg" className="w-full"><Link to="/app/credits">{t(`Nạp 50.000đ để mở phòng này`, `Top up 50,000đ to unlock this room`)}</Link></Button>
          : <Button size="lg" className="w-full" disabled={busy || balance === null} onClick={() => void unlock()}><Crown aria-hidden /> {t(`Mở khóa phòng này · ${ROOM_UNLOCK_CREDITS} xu`, `Unlock this room · ${ROOM_UNLOCK_CREDITS} credits`)}</Button>}
        <p className="drama-paywall-bal">{t("Số dư", "Balance")}: {balance ?? "…"} {t("xu", "credits")}</p>
        <Button asChild variant="outline" size="lg" className="w-full"><Link to="/app/credits">{t("Gói tháng: drama không giới hạn", "Monthly pass: unlimited drama")}</Link></Button>
      </div>
    </div>}
  </div></RoomFocus>;
}

function NarrCard({ n }: { n: Narration }) {
  return <aside className="drama-narr" aria-label={n.title}>
    <span>📖 {n.title}</span><p>{n.text}</p><b>👉 {n.nudge}</b>
  </aside>;
}
function EventCard({ e, p }: { e: NonNullable<Line["event"]>; p?: PersonaRow | undefined }) {
  return <div className="drama-event" role="status">
    {p ? <Face p={p} size={44} /> : <span className="drama-event-icon" aria-hidden>{e.icon}</span>}
    <div><b>{p ? `${e.icon} ` : ""}{e.title}</b>{e.sub && <small>{e.sub}</small>}</div>
  </div>;
}

type HallRow = { id: string; headline: string; quote: string; ending: string; heat: number; votes: number; cast_names: string[]; created_at: string };
function HallOfFame() {
  const { t } = useLang();
  const list = useServerFn(listHallOfFame);
  const vote = useServerFn(voteDramaRoom);
  const [rows, setRows] = useState<HallRow[] | null>(null);
  useEffect(() => { void list().then((r) => setRows(r.rooms as HallRow[])).catch(() => setRows([])); }, [list]);
  if (rows === null) return <p className="drama-loading">{t("Đang tải biến…", "Loading the tea…")}</p>;
  if (!rows.length) return <p className="drama-empty">☕ {t("Chưa có phốt nào tuần này. Mở khóa một phòng, chơi tới cái kết rồi đăng lên nhé!", "No scandals this week yet. Unlock a room, play to the ending and post it!")}</p>;
  return <ol className="drama-hall">{rows.map((r, i) => <li key={r.id} className="drama-card">
    <span className="drama-card-tag">#{i + 1} · 🔥 {r.heat}</span>
    <h3>{r.headline}</h3>
    {r.quote && <blockquote>“{r.quote}”</blockquote>}
    <button type="button" className="drama-vote" onClick={() => void vote({ data: { room_id: r.id } }).then((v) => setRows((rs) => rs?.map((x) => x.id === r.id ? { ...x, votes: v.votes } : x) ?? null)).catch(() => {})}>🍿 {r.votes}</button>
  </li>)}</ol>;
}

function ShareCard({ t, cast, faces, ending, heat, crashed, lines, topic, published, onPublish, onAgain }: { t: (vi: string, en: string) => string; cast: string[]; faces: (PersonaRow | undefined)[]; ending: string; heat: number; crashed: boolean; lines: Line[]; topic: string; published: boolean; onPublish: (headline: string, quote: string) => Promise<void>; onAgain: () => void }) {
  const quote = [...lines].filter((l) => !l.me && !l.system).sort((a, b) => b.text.length - a.text.length)[0];
  const score = redFlagScore(heat, crashed);
  const headline = `${cast.join(" vs ")} — ${ending}`;
  const facesRef = useRef<HTMLDivElement>(null);
  async function share() {
    const srcs = Array.from(facesRef.current?.querySelectorAll("img") ?? []).map((i) => i.src);
    const bitmaps = await Promise.all(cast.slice(0, 3).map(async (_, i) => {
      const u = srcs[i]; if (!u) return null;
      try { const b = await (await fetch(u, { mode: "cors" })).blob(); return await createImageBitmap(b); } catch { return null; }
    }));
    const W = 1080, H = 1350;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    const serif = "Georgia, 'Times New Roman', serif"; const sans = "Impact, 'Arial Black', sans-serif";
    // newsprint
    g.fillStyle = "#f3ecdc"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    // masthead
    g.fillStyle = "#d1121b"; g.fillRect(0, 0, W, 190);
    g.fillStyle = "#fff"; g.font = `150px ${sans}`; g.textAlign = "center"; g.fillText("THE DAILY TÁN", W / 2, 150);
    g.fillStyle = "#111"; g.fillRect(0, 190, W, 50);
    g.fillStyle = "#ffd400"; g.font = `bold 28px ${sans}`;
    g.fillText(`${t("SỐ ĐẶC BIỆT", "EXCLUSIVE")} · ${new Date().toLocaleDateString("vi-VN")} · ${t("GIÁ: 1 LY TRÀ SỮA", "PRICE: ONE BUBBLE TEA")}`, W / 2, 226);
    // headline
    g.fillStyle = "#111"; g.textAlign = "left"; g.font = `96px ${sans}`;
    const yHead = wrap(g, ending.toUpperCase() + "!", 60, 350, 960, 100);
    // photos
    const photoY = yHead + 40, ph = 380;
    const faces = cast.slice(0, 3); const pw = (960 - (faces.length - 1) * 24) / Math.max(faces.length, 1);
    faces.forEach((name, i) => {
      const x = 60 + i * (pw + 24);
      g.save(); g.translate(x + pw / 2, photoY + ph / 2); g.rotate((i - 1) * 0.03);
      g.fillStyle = "#fff"; g.fillRect(-pw / 2, -ph / 2, pw, ph);
      const iw = pw - 28, ih = ph - 90, ix = -pw / 2 + 14, iy = -ph / 2 + 14;
      g.fillStyle = "#222"; g.fillRect(ix, iy, iw, ih);
      const bm = bitmaps[i];
      if (bm) {
        const sc = Math.max(iw / bm.width, ih / bm.height); const sw = iw / sc, sh = ih / sc;
        g.save(); g.filter = "grayscale(0.35) contrast(1.15)";
        g.drawImage(bm, (bm.width - sw) / 2, Math.max(0, (bm.height - sh) / 3), sw, sh, ix, iy, iw, ih); g.restore();
      } else { g.fillStyle = "#ffd400"; g.font = `bold ${Math.min(140, pw / 2)}px ${sans}`; g.textAlign = "center"; g.fillText(name.charAt(0).toUpperCase(), 0, 20); }
      g.textAlign = "center";
      g.fillStyle = "#111"; g.font = `bold 34px ${serif}`; g.fillText(name.toUpperCase(), 0, ph / 2 - 28);
      g.restore();
    });
    // stamp
    g.save(); g.translate(W - 230, photoY + ph - 20); g.rotate(-0.25);
    g.strokeStyle = "#d1121b"; g.lineWidth = 10; g.strokeRect(-190, -60, 380, 120);
    g.fillStyle = "#d1121b"; g.font = `86px ${sans}`; g.textAlign = "center"; g.fillText(t("BỊ BẮT", "BUSTED"), 0, 32);
    g.restore();
    // quote + topic
    let y = photoY + ph + 70; g.textAlign = "left";
    if (quote) { g.fillStyle = "#111"; g.font = `italic bold 40px ${serif}`; y = wrap(g, `“${quote.text.slice(0, 140)}”`, 60, y, 960, 50); g.font = `bold 28px ${sans}`; g.fillStyle = "#d1121b"; g.fillText(`— ${quote.speaker.toUpperCase()}`, 60, y + 44); y += 90; }
    g.fillStyle = "#444"; g.font = `30px ${serif}`; wrap(g, topic.slice(0, 120), 60, y, 960, 38);
    // footer band
    g.fillStyle = "#111"; g.fillRect(0, H - 150, W, 150);
    g.fillStyle = "#ffd400"; g.font = `64px ${sans}`; g.fillText(`🚩 RED FLAG ${score}/10`, 60, H - 55);
    g.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { const bw = (i * 7) % 3 + 2; g.fillRect(780 + i * 5.5, H - 125, bw, 70); }
    g.font = `22px ${sans}`; g.fillText("tangpt.lovable.app", 790, H - 30);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    const file = new File([blob], "tan-scandal.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Tán-Scandal" }).catch(() => {}); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tan-scandal.png"; a.click();
  }
  return <div className="drama-end">
    <div className="drama-card">
      <span className="drama-card-tag">☕ {t("TIN NÓNG", "BREAKING TEA")}</span>
      <div ref={facesRef} className="drama-stack">{faces.slice(0, 3).map((p, i) => <Face key={i} p={p} size={44} />)}</div>
      <h3>{headline}</h3>
      {quote && <blockquote>“{quote.text}” <cite>— {quote.speaker}</cite></blockquote>}
      <p className="drama-score">🚩 Red flag {score}/10</p>
    </div>
    <div className="drama-end-actions">
      <Button onClick={() => void share()}><Share2 aria-hidden /> {t("Chia sẻ", "Share")}</Button>
      <Button variant="secondary" disabled={published} onClick={() => void onPublish(headline, quote ? `${quote.text} — ${quote.speaker}` : "").catch(() => {})}><Trophy aria-hidden /> {published ? t("Đã đăng", "Posted") : t("Đăng Bảng Bóc Phốt", "Post to Hall of Fame")}</Button>
      <Button variant="outline" onClick={onAgain}>{t("Xong", "Done")}</Button>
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
  return yy;
}


/** Full-screen focus while a room is live: hides the app's bottom navigation. */
function RoomFocus({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.body.classList.add("drama-focus");
    return () => document.body.classList.remove("drama-focus");
  }, []);
  return <>{children}</>;
}
