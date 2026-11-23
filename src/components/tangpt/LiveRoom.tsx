import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Radio, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "./Language";
import { useMediaUrl, usePublishedPersonas, type PersonaRow } from "@/lib/tangpt-personas";
import { hostLiveTick, postLiveComment } from "@/lib/live-room.functions";

const CHEERS = ["❤️", "🌹", "🧋", "🎉", "🔥", "💎"] as const;

function useViewerName() {
  const [name, setName] = useState("");
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata as Record<string, unknown> | undefined;
      const full = typeof meta?.["full_name"] === "string" ? (meta["full_name"] as string) : "";
      setName((full || data.user?.email?.split("@")[0] || "Khách").slice(0, 40));
    });
  }, []);
  return name;
}

export function LiveLobby() {
  const { t } = useLang();
  const personas = usePublishedPersonas() ?? [];
  return <div className="live-lobby">
    <h1><Radio /> {t("Phòng live", "Live rooms")}</h1>
    <p className="live-sub">{t("Vào xem nhân vật livestream, bình luận và thả quà cùng mọi người.", "Watch a character go live, comment and send cheers with everyone.")}</p>
    <div className="live-grid">{personas.map((p: PersonaRow) => <LiveCard key={p.id} persona={p} />)}</div>
  </div>;
}

function LiveCard({ persona }: { persona: PersonaRow }) {
  const img = useMediaUrl(persona.vidu_avatar_image_url || persona.gallery_urls[0] || "");
  return <Link to="/app/live/$slug" params={{ slug: persona.slug }} className="live-card">
    {img ? <img src={img} alt={persona.name} loading="lazy" /> : <div className="live-card-ph">{persona.name[0]}</div>}
    <span className="live-badge">LIVE</span>
    <strong>{persona.name}</strong><small>{persona.city}</small>
  </Link>;
}

type Msg = { id: string; kind: string; display_name: string; content: string; gift_emoji: string; created_at: string };

export function LiveRoom({ slug }: { slug: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const name = useViewerName();
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const { data: persona } = useQuery({
    queryKey: ["live-persona", slug],
    queryFn: async () => (await supabase.from("personas").select("name, city, vidu_avatar_image_url, intro_video_url, gallery_urls").eq("slug", slug).maybeSingle()).data,
  });
  const img = useMediaUrl(persona?.vidu_avatar_image_url || persona?.gallery_urls?.[0] || "");
  const video = useMediaUrl(persona?.intro_video_url || "");
  const { data: messages = [] } = useQuery({
    queryKey: ["live-messages", slug],
    refetchInterval: 3000,
    queryFn: async (): Promise<Msg[]> => {
      const { data } = await supabase.from("live_room_messages").select("id, kind, display_name, content, gift_emoji, created_at")
        .eq("persona_slug", slug).order("created_at", { ascending: false }).limit(60);
      return (data ?? []).reverse();
    },
  });
  const latestHost = [...messages].reverse().find((m) => m.kind === "host");

  // While someone is watching, nudge the host to answer pending comments (server rate-limits).
  useEffect(() => {
    const id = window.setInterval(() => { if (!document.hidden) void hostLiveTick({ data: { slug } }).then((r) => { if (r.replied) void qc.invalidateQueries({ queryKey: ["live-messages", slug] }); }).catch(() => {}); }, 4000);
    return () => window.clearInterval(id);
  }, [slug, qc]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages.length]);

  async function post(kind: "comment" | "gift", content: string, gift_emoji = "") {
    if (!name) return;
    await postLiveComment({ data: { slug, name, kind, content, gift_emoji } });
    void qc.invalidateQueries({ queryKey: ["live-messages", slug] });
  }

  return <div className="live-room">
    <div className="live-stage">
      {video ? <video src={video} autoPlay muted loop playsInline poster={img || undefined} /> : img ? <img src={img} alt={persona?.name ?? ""} /> : null}
      <span className="live-badge">LIVE</span>
      {latestHost && <p className="live-caption" aria-live="polite"><b>{latestHost.display_name}:</b> {latestHost.content}</p>}
    </div>
    <div className="live-chat" ref={listRef}>
      {messages.length === 0 && <p className="live-empty">{t(`Hãy là người đầu tiên chào ${persona?.name ?? ""}!`, `Be the first to say hi to ${persona?.name ?? ""}!`)}</p>}
      {messages.map((m) => <p key={m.id} className={`live-msg live-msg-${m.kind}`}>
        <b>{m.display_name}</b> {m.kind === "gift" ? <>{t("đã tặng", "sent")} {m.gift_emoji}</> : m.content}
      </p>)}
    </div>
    <div className="live-cheers">{CHEERS.map((e) => <button key={e} type="button" onClick={() => void post("gift", "", e)} aria-label={t(`Thả ${e}`, `Send ${e}`)}>{e}</button>)}</div>
    <form className="live-input" onSubmit={(e) => { e.preventDefault(); const c = draft.trim(); if (!c) return; setDraft(""); void post("comment", c); }}>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} placeholder={t("Bình luận...", "Say something...")} aria-label={t("Bình luận", "Comment")} />
      <Button type="submit" variant="gradient" size="icon" disabled={!draft.trim()} aria-label={t("Gửi", "Send")}><Send /></Button>
    </form>
  </div>;
}
