import { useDramaReading } from "@/hooks/use-drama-reading";
import { Button } from "@/components/ui/button";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, Eye, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "./Language";
import { usePublishedPersonas } from "@/lib/tangpt-personas";
import { CompanionAvatar } from "./CompanionAvatar";
import { ProofCard } from "./DramaRoom";
import type { EvidenceKind, ScenarioProof } from "@/lib/drama";

type WLine = { id: number; speaker: string; text: string; me?: boolean; system?: boolean; spec?: string; evidence?: { kind: EvidenceKind; caption: string }; narr?: { title: string; text: string; nudge: string }; event?: { icon: string; title: string; sub?: string } };
type WState = { topic: string; heat: number; round: number; ended: boolean; busy: boolean; cast: string[]; proof?: ScenarioProof; lines: WLine[] };
const REACTS = ["😱", "🔥", "🍿", "🤡", "💀", "🚩"];

/** Friend spectator view: watches the host's room live and can throw comments the characters react to. */
export function DramaWatch({ roomId }: { roomId: string }) {
  const { lang, t } = useLang();
  const all = usePublishedPersonas();
  const byName = useMemo(() => new Map((all ?? []).map((p) => [p.name, p])), [all]);
  const [st, setSt] = useState<WState | null>(null);
  const [name, setName] = useState("");
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState(0);
  const chan = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const { feed, onScroll, jump, unread } = useDramaReading(st?.lines.at(-1)?.id, st?.busy ? "typing" : "", roomId);

  useEffect(() => { setName(localStorage.getItem("drama-watch-name") ?? ""); }, []);
  useEffect(() => {
    const ch = supabase.channel(`drama-${roomId}`, { config: { broadcast: { self: false }, presence: { key: `w-${Math.random().toString(36).slice(2)}` } } });
    ch.on("broadcast", { event: "state" }, ({ payload }) => { if (payload) setSt(payload as WState); })
      .subscribe((s) => { if (s === "SUBSCRIBED") { void ch.track({ watcher: true }); void ch.send({ type: "broadcast", event: "hello", payload: {} }); } });
    chan.current = ch;
    return () => { void supabase.removeChannel(ch); };
  }, [roomId]);

  const comment = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim(); const n = name.trim() || t("Bạn bí ẩn", "Mystery friend");
    if (!text || Date.now() - sent < 8000) return;
    localStorage.setItem("drama-watch-name", n);
    void chan.current?.send({ type: "broadcast", event: "comment", payload: { name: n, text } });
    setDraft(""); setSent(Date.now());
  };
  const react = (emoji: string) => void chan.current?.send({ type: "broadcast", event: "comment", payload: { emoji } });

  return <div className="drama-room">
    <header className="drama-head">
      <span className="drama-badge"><Eye aria-hidden /> {t("Đang hóng", "Watching live")}</span>
      <div className="drama-heat" data-tier={(st?.heat ?? 0) >= 75 ? "hot" : (st?.heat ?? 0) >= 45 ? "warm" : "cool"}><span style={{ width: `${st?.heat ?? 0}%` }} /><em>{st ? `${st.topic} ${"🔥".repeat(st.heat >= 75 ? 3 : st.heat >= 45 ? 2 : 1)}` : t("Đang kết nối…", "Connecting…")}</em></div>
      <Link to="/" className="drama-x" aria-label={t("Rời", "Leave")}>✕</Link>
    </header>
    <div className="drama-feed" ref={feed} onScroll={onScroll}>
      {!st && <p className="drama-loading">{t("Đang chờ chủ phòng… Phòng phải đang mở để bạn hóng.", "Waiting for the host… The room has to be open for you to watch.")}</p>}
      {st?.proof && <div className="drama-system-wrap drama-pinned"><ProofCard kind={st.proof.kind} caption={st.proof.caption[lang === "en" ? 1 : 0]} detail={st.proof} who={st.proof.owner} /></div>}
      {st?.lines.map((l) => l.narr ? <aside key={l.id} className="drama-narr"><span>📖 {l.narr.title}</span><p>{l.narr.text}</p></aside>
        : l.system ? <div key={l.id} className="drama-system-wrap">{l.event ? <div className="drama-event"><span className="drama-event-icon" aria-hidden>{l.event.icon}</span><div><b>{l.event.title}</b>{l.event.sub && <small>{l.event.sub}</small>}</div></div> : <div className="drama-system">{l.text}</div>}</div>
        : <div key={l.id} className={`drama-msg ${l.me ? "me" : ""}`}>
          {!l.me && <CompanionAvatar name={l.speaker} slug={byName.get(l.speaker)?.slug} size="small" />}
          <div className="drama-bubble"><strong>{l.speaker}</strong><p>{l.text}</p>{l.evidence && <ProofCard kind={l.evidence.kind} caption={l.evidence.caption} detail={st.proof} who={st.proof?.owner} />}</div>
        </div>)}
      {st?.busy && <div className="drama-system-wrap"><div className="drama-system">💬 …</div></div>}
      {st?.ended && <div className="drama-system-wrap"><div className="drama-system">🎬 {t("Drama đã kết thúc!", "The drama is over!")}</div></div>}
    </div>
    {unread && <div className="drama-jump"><Button size="sm" onClick={jump}><ArrowDown aria-hidden />{t("Tin nhắn mới", "New messages")}</Button></div>}
    <div className="drama-dock">
      <div className="drama-cards">{REACTS.map((e) => <button key={e} type="button" aria-label={e} onClick={() => react(e)}>{e}</button>)}</div>
      <form className="drama-compose" onSubmit={comment}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder={t("Tên bạn", "Your name")} aria-label={t("Tên bạn", "Your name")} style={{ maxWidth: 110 }} />
        <textarea rows={1} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={200} placeholder={t("Chen vào một câu… họ sẽ nổi giận đó 😏", "Butt in… they'll get mad 😏")} aria-label={t("Bình luận", "Comment")} />
        <button type="submit" aria-label={t("Gửi", "Send")} disabled={!draft.trim() || !st || st.ended}><Send /></button>
      </form>
    </div>
  </div>;
}
