import { createFileRoute } from "@tanstack/react-router";
import { EvaluationPanel } from "@/components/tangpt/admin/EvaluationPanel";
import { AdminGate } from "@/components/tangpt/admin/AdminGate";

export const Route = createFileRoute("/app/admin/evaluation")({
  component: () => <AdminGate><EvaluationPanel /></AdminGate>,
  head: () => ({ meta: [
    { title: "Đánh giá nhân vật — TánGPT" },
    { name: "description", content: "Trang quản trị nội bộ để chấm điểm chất lượng hội thoại của nhân vật TánGPT theo nhiều chiều." },
    { property: "og:title", content: "Đánh giá nhân vật — TánGPT" },
    { property: "og:description", content: "Trang quản trị nội bộ để chấm điểm chất lượng hội thoại của nhân vật TánGPT theo nhiều chiều." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
