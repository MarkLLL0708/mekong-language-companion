import { createFileRoute } from "@tanstack/react-router";
import { LiveRoom } from "@/components/tangpt/LiveRoom";

export const Route = createFileRoute("/app/live/$slug")({
  head: () => ({ meta: [
    { title: "Đang live — TánGPT" },
    { name: "description", content: "Trò chuyện cùng nhân vật đang livestream trên TánGPT." },
    { property: "og:title", content: "Đang live — TánGPT" },
    { property: "og:description", content: "Trò chuyện cùng nhân vật đang livestream trên TánGPT." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LiveRoomPage,
});

function LiveRoomPage() {
  const { slug } = Route.useParams();
  return <LiveRoom slug={slug} />;
}
