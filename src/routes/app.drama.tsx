import { createFileRoute } from "@tanstack/react-router";
import { DramaRoom } from "@/components/tangpt/DramaRoom";

export const Route = createFileRoute("/app/drama")({
  head: () => ({ meta: [
    { title: "Phòng Hóng Biến — TánGPT" },
    { name: "description", content: "Chọn 2–5 nhân vật, tung tin đồn và xem họ tranh giành bạn trong nhóm chat drama." },
    { property: "og:title", content: "Phòng Hóng Biến — TánGPT" },
    { property: "og:description", content: "Chọn 2–5 nhân vật, tung tin đồn và xem họ tranh giành bạn trong nhóm chat drama." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: DramaRoom,
});
