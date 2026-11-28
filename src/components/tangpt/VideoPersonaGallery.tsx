import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin, Pause, Play, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "./Language";

type VideoPersona = {
  slug: string;
  name: string;
  city: readonly [string, string];
  photo: string;
  video: string;
};

export function VideoPersonaGallery({ personas }: { personas: VideoPersona[] }) {
  const { t } = useLang();
  const gallery = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) setPlaying(false);
    const update = () => setPlaying(!motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    gallery.current?.querySelectorAll("video").forEach((video) => {
      if (playing) void video.play().catch(() => setPlaying(false));
      else video.pause();
    });
  }, [playing]);

  return <>
    <div className="video-gallery-heading">
      <div className="section-heading">
        <span>{t("GỌI VIDEO", "VIDEO CALL")}</span>
        <h2 id="video-gallery-title">{t("Một cuộc gọi. Một chút rung động.", "One call. A little chemistry.")}</h2>
      </div>
      <Button variant="outline" size="icon" className="video-gallery-motion" onClick={() => setPlaying((value) => !value)}
        aria-label={playing ? t("Tạm dừng video", "Pause videos") : t("Phát video", "Play videos")}
        title={playing ? t("Tạm dừng video", "Pause videos") : t("Phát video", "Play videos")}>
        {playing ? <Pause /> : <Play />}
      </Button>
    </div>
    <div ref={gallery} className="video-persona-grid" aria-label={t("Nhân vật có video", "Video personas")}>
      {personas.map((persona) => <article key={persona.slug} className="video-persona-card">
        <div className="video-persona-frame">
          <video src={persona.video} poster={persona.photo} autoPlay loop muted playsInline preload="metadata"
            aria-label={t(`Video giới thiệu ${persona.name}`, `${persona.name} introduction video`)} />
          <span className="video-persona-label">{t("AI · Giới thiệu", "AI · Intro")}</span>
        </div>
        <div className="video-persona-details">
          <h3>{persona.name}</h3>
          <p><MapPin aria-hidden="true" />{t(persona.city[0], persona.city[1])}</p>
          <Button asChild variant="secondary" className="video-persona-call">
            <Link to="/app/start/$slug" params={{ slug: persona.slug }} search={{ call: true }}
              aria-label={t(`Gọi ${persona.name}`, `Call ${persona.name}`)}><Video aria-hidden="true" />{t("Gọi", "Call")}</Link>
          </Button>
        </div>
      </article>)}
    </div>
    <p className="ai-disclosure">{t("Nhân vật AI · Video giới thiệu, không phải cuộc gọi trực tiếp.", "AI characters · Introduction clips, not live calls.")}</p>
  </>;
}