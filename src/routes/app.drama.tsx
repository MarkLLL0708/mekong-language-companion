import { createFileRoute } from "@tanstack/react-router";
import { DramaRoom } from "@/components/tangpt/DramaRoom";
import { DramaWatch } from "@/components/tangpt/DramaWatch";

export const Route = createFileRoute("/app/drama")({
  head: () => ({ meta: [
    { title: "Phòng Hóng Biến — TánGPT" },
    { name: "description", content: "Chọn hai nhân vật và một tình huống đời thật; tham gia câu chuyện hoặc mời bạn bè xem drama trực tiếp." },
    { property: "og:title", content: "Phòng Hóng Biến — TánGPT" },
    { property: "og:description", content: "Chọn hai nhân vật và một tình huống đời thật; tham gia câu chuyện hoặc mời bạn bè xem drama trực tiếp." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  validateSearch: (s: Record<string, unknown>): { watch?: string } => (typeof s["watch"] === "string" && /^[0-9a-f-]{36}$/i.test(s["watch"]) ? { watch: s["watch"] } : {}),
  component: DramaPage,
});

function DramaPage() {
  const { watch } = Route.useSearch();
  return watch ? <DramaWatch roomId={watch} /> : <DramaRoom />;
}
