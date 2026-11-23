import { createFileRoute } from "@tanstack/react-router";
import { LiveLobby } from "@/components/tangpt/LiveRoom";

export const Route = createFileRoute("/app/live/")({
  head: () => ({ meta: [
    { title: "Phòng live — TánGPT" },
    { name: "description", content: "Xem nhân vật TánGPT livestream, bình luận và thả quà cùng mọi người." },
    { property: "og:title", content: "Phòng live — TánGPT" },
    { property: "og:description", content: "Xem nhân vật TánGPT livestream, bình luận và thả quà cùng mọi người." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LiveLobby,
});
