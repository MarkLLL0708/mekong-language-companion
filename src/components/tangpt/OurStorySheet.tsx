import { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "./Language";
import { supabase } from "@/integrations/supabase/client";
import { LEVELS, daysKnown, progressFor } from "@/lib/relationship-progress";

export function OurStorySheet({ companionId, name, score, since, onClose }: {
  companionId: string; name: string; score: number; since: string; onClose: () => void;
}) {
  const { t, lang } = useLang();
  const vi = lang === "vi";
  const [stats, setStats] = useState<{ messages: number; memories: number; gifts: number } | null>(null);
  useEffect(() => {
    let active = true;
    const count = (table: "companion_messages" | "companion_memories" | "call_gifts") =>
      supabase.from(table).select("id", { count: "exact", head: true }).eq("companion_id", companionId).then((r) => r.count ?? 0);
    void Promise.all([count("companion_messages"), count("companion_memories"), count("call_gifts")])
      .then(([messages, memories, gifts]) => { if (active) setStats({ messages, memories, gifts }); });
    return () => { active = false; };
  }, [companionId]);
  const { level, ratio, toNext } = progressFor(score);
  const current = LEVELS[level]!;
  return <div className="memory-sheet fade-up" role="dialog" aria-label={t("Câu chuyện của hai ta", "Our story")}>
    <header>
      <h2>{t(`Câu chuyện với ${name}`, `Your story with ${name}`)}</h2>
      <Button variant="ghost" size="icon" aria-label={t("Đóng", "Close")} onClick={onClose}><X /></Button>
    </header>
    <div className="memory-body story-sheet">
      <section className="level-hero">
        <span className="level-emoji" aria-hidden>{current.emoji}</span>
        <strong>{vi ? current.vi : current.en}</strong>
        <small>{t(`Cấp ${level + 1}/6`, `Level ${level + 1} of 6`)}</small>
        <div className="level-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}><i style={{ width: `${ratio * 100}%` }} /></div>
        <p>{toNext > 0 ? t(`Còn ${toNext} điểm thân thiết để lên cấp. Trò chuyện thật lòng, tặng quà và ghé thăm mỗi ngày.`, `${toNext} closeness points to the next level. Chat honestly, send gifts and visit daily.`) : t("Hai bạn đã thân nhất rồi 💞", "You two are as close as it gets 💞")}</p>
      </section>
      <section className="story-stats">
        <div><b>{daysKnown(since)}</b><span>{t("ngày quen nhau", "days together")}</span></div>
        <div><b>{stats?.messages ?? "–"}</b><span>{t("tin nhắn", "messages")}</span></div>
        <div><b>{stats?.memories ?? "–"}</b><span>{t("điều đã nhớ", "memories")}</span></div>
        <div><b>{stats?.gifts ?? "–"}</b><span>{t("món quà", "gifts")}</span></div>
      </section>
      <section className="level-list">
        <h3>{t("Các mốc", "Milestones")}</h3>
        {LEVELS.map((l, i) => <div key={l.en} className={`level-row${i <= level ? " is-open" : ""}`}>
          <span aria-hidden>{i <= level ? l.emoji : <Lock size={16} />}</span>
          <div><strong>{vi ? l.vi : l.en}</strong><small>{vi ? l.unlockVi : l.unlockEn}</small></div>
        </div>)}
      </section>
    </div>
  </div>;
}
