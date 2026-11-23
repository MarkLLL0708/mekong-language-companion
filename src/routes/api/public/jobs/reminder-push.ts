import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { isReminderPushDue, reminderNotification, PUSH_WINDOW_MS } from "@/lib/reminder-push";

/** Every-minute job: send a phone notification for each newly due reminder. */
export const Route = createFileRoute("/api/public/jobs/reminder-push")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const publicKey = process.env["VAPID_PUBLIC_KEY"], privateKey = process.env["VAPID_PRIVATE_KEY"];
        if (!publicKey || !privateKey) return Response.json({ error: "push_not_configured" }, { status: 500 });
        const { buildPushPayload } = await import("@block65/webcrypto-web-push");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const now = new Date();
        const { data: due, error } = await supabaseAdmin.from("companion_reminders")
          .select("id,user_id,companion_id,title,due_at,done,pushed_at")
          .eq("done", false).is("pushed_at", null)
          .lte("due_at", now.toISOString()).gte("due_at", new Date(now.getTime() - PUSH_WINDOW_MS).toISOString()).limit(200);
        if (error) { console.error("reminder push query failed", error.message); return Response.json({ error: "internal_error" }, { status: 500 }); }
        const list = (due ?? []).filter((r) => isReminderPushDue(r, now));
        if (!list.length) return Response.json({ sent: 0 });
        const userIds = [...new Set(list.map((r) => r.user_id))];
        const companionIds = [...new Set(list.map((r) => r.companion_id))];
        const [{ data: subs }, { data: comps }] = await Promise.all([
          supabaseAdmin.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth").in("user_id", userIds),
          supabaseAdmin.from("companions").select("id,name").in("id", companionIds),
        ]);
        const names = new Map((comps ?? []).map((c) => [c.id, c.name as string]));
        const vapid = { subject: "mailto:support@tangpt.app", publicKey, privateKey };
        let sent = 0; const dead = new Set<string>();
        for (const r of list) {
          // Mark first so an overlapping run can never send the same reminder twice.
          const { data: claimed } = await supabaseAdmin.from("companion_reminders").update({ pushed_at: now.toISOString() }).eq("id", r.id).is("pushed_at", null).select("id");
          if (!claimed?.length) continue;
          const note = reminderNotification(names.get(r.companion_id) ?? "TánGPT", r.title, r.companion_id);
          for (const s of (subs ?? []).filter((x) => x.user_id === r.user_id)) {
            try {
              const payload = await buildPushPayload({ data: JSON.stringify(note), options: { ttl: 3600, urgency: "high" } },
                { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh, auth: s.auth } }, vapid);
              const res = await fetch(s.endpoint, payload);
              if (res.status === 404 || res.status === 410) dead.add(s.id); else if (res.ok) sent++;
              else console.error("push rejected", res.status);
            } catch (e) { console.error("push failed", e instanceof Error ? e.message : e); }
          }
        }
        if (dead.size) await supabaseAdmin.from("push_subscriptions").delete().in("id", [...dead]);
        return Response.json({ reminders: list.length, sent });
      },
    },
  },
});
