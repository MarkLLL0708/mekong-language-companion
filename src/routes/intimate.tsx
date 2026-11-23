import { createFileRoute } from "@tanstack/react-router";
import { IntimatePage } from "@/components/tangpt/IntimatePage";

export const Route = createFileRoute("/intimate")({
  head: () => ({ meta: [
    { title: "Intimate — TánGPT" },
    { name: "description", content: "Chế độ trò chuyện thân mật 18+ với nhân vật AI: trêu đùa, khoảnh khắc riêng tư và trí nhớ dài hạn." },
    { property: "og:title", content: "Intimate — TánGPT" },
    { property: "og:description", content: "Đêm muộn rồi, nói chuyện thật lòng đi. Khám phá chế độ Intimate 18+." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: IntimatePage,
});
