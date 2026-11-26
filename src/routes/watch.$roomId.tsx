import { createFileRoute } from "@tanstack/react-router";
import { DramaWatch } from "@/components/tangpt/DramaWatch";

export const Route = createFileRoute("/watch/$roomId")({
  head: () => ({ meta: [
    { title: "Watch the drama live — TánGPT" },
    { name: "description", content: "Your friend invited you to watch their TánGPT drama live. Jump in, react and butt in." },
    { property: "og:title", content: "Come watch my drama live 🍿 — TánGPT" },
    { property: "og:description", content: "One tap to watch the gossip unfold and throw in your own comment." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: WatchPage,
});

function WatchPage() {
  const { roomId } = Route.useParams();
  return <main className="drama-watch-page"><DramaWatch roomId={roomId} /></main>;
}
