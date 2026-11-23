import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { startCompanion, type PersonaRow } from "@/lib/tangpt-personas";
import { defaultAddress } from "@/lib/tangpt-gender";
import { useProfile } from "@/lib/tangpt-profile";
import { useIsPersonaAdmin } from "@/lib/tangpt-admin";
import { effectiveTier } from "@/lib/plan-billing";
import { useLang } from "@/components/tangpt/Language";

type Search = { call?: boolean | undefined; intimate?: boolean | undefined };

export const Route = createFileRoute("/app/start/$slug")({
  validateSearch: (s: Record<string, unknown>): Search => ({ call: s["call"] === true || s["call"] === "1" || s["call"] === 1 || undefined, intimate: s["intimate"] === true || s["intimate"] === "1" || s["intimate"] === 1 || undefined }),
  component: StartRoute,
  head: () => ({ meta: [
    { title: "Đang mở cuộc trò chuyện | TánGPT" },
    { name: "description", content: "Mở cuộc trò chuyện với nhân vật AI của bạn trên TánGPT." },
    { property: "og:title", content: "Đang mở cuộc trò chuyện | TánGPT" },
    { property: "og:description", content: "Mở cuộc trò chuyện với nhân vật AI của bạn trên TánGPT." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function StartRoute() {
  const { slug } = Route.useParams();
  const { call, intimate } = Route.useSearch();
  const navigate = useNavigate();
  const profile = useProfile();
  const admin = useIsPersonaAdmin();
  const { t } = useLang();
  const ran = useRef(false);

  useEffect(() => {
    if (!profile || admin.loading || ran.current) return;
    ran.current = true;
    void (async () => {
      if (!profile.userId) { navigate({ to: "/login", search: { mode: "signup" } }); return; }
      if (intimate) {
        const { data: p } = await supabase.from("profiles").select("plan_tier, plan_expires_at, subscription_status").eq("id", profile.userId).maybeSingle();
        if (!admin.isAdmin && effectiveTier(p) !== "intimate_pass") { navigate({ to: "/intimate" }); return; }
      }
      const { data: persona } = await supabase.from("personas").select("*").eq("slug", slug).eq("published", true).maybeSingle();
      if (!persona) { navigate({ to: "/app" }); return; }
      const [self, other] = defaultAddress(profile.gender, profile.targetGender);
      const id = await startCompanion(profile.userId, persona as PersonaRow, { addressSelf: self, addressOther: other, userGender: profile.gender, targetGender: profile.targetGender });
      if (intimate) await supabase.from("companions").update({ intimate_mode: true }).eq("id", id);
      navigate({ to: "/app/chat/$companionId", params: { companionId: id }, search: call ? { call: true } : {}, replace: true });
    })().catch(() => navigate({ to: "/app" }));
  }, [profile, admin.loading, admin.isAdmin, slug, call, intimate, navigate]);

  return <div className="grid min-h-[60dvh] place-items-center text-muted-foreground">{t("Đang mở cuộc trò chuyện…", "Opening your chat…")}</div>;
}
