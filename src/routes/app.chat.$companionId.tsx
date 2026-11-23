import { createFileRoute } from "@tanstack/react-router";
import { ChatScreen } from "@/components/tangpt/ChatScreen";

export const Route = createFileRoute("/app/chat/$companionId")({
  validateSearch: (s: Record<string, unknown>): { call?: boolean | undefined; draft?: string | undefined } => ({ call: s["call"] === true || s["call"] === "1" || s["call"] === 1 || undefined, draft: typeof s["draft"] === "string" ? s["draft"].slice(0, 500) : undefined }),
  component: ChatRoute,
  head: () => ({
    meta: [
      { title: "Trò chuyện cùng bạn gái AI | TánGPT" },
      { name: "description", content: "Nhắn tin tự nhiên với nhân vật AI của bạn trên TánGPT." },
      { property: "og:title", content: "Trò chuyện cùng bạn gái AI | TánGPT" },
      { property: "og:description", content: "Nhắn tin tự nhiên với nhân vật AI của bạn trên TánGPT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function ChatRoute() {
  const { companionId } = Route.useParams();
  const { call, draft } = Route.useSearch();
  return <ChatScreen companionId={companionId} autoCall={call === true} initialDraft={draft} />;
}
