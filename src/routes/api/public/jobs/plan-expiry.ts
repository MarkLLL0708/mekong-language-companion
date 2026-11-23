import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Daily job: return expired Video/Intimate passes to the free tier. */
export const Route = createFileRoute("/api/public/jobs/plan-expiry")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.rpc("expire_plan_tiers");
        if (error) { console.error("plan expiry failed", error.message); return Response.json({ error: "internal_error" }, { status: 500 }); }
        return Response.json({ expired: data ?? 0 });
      },
    },
  },
});
