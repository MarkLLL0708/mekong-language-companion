import { createFileRoute } from "@tanstack/react-router";
import { CreditsPage } from "@/components/tangpt/CreditsPage";

export const Route = createFileRoute("/app/credits")({
  head: () => ({ meta: [
    { title: "Gói thành viên — TánGPT" },
    { name: "description", content: "Chọn Gói Video hoặc Gói Thân Mật 30 ngày của TánGPT." },
    { property: "og:title", content: "Gói thành viên — TánGPT" },
    { property: "og:description", content: "Chọn Gói Video hoặc Gói Thân Mật 30 ngày của TánGPT." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CreditsPage,
});
