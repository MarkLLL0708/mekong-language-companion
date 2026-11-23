import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Curated pool administration is never authorized by a client-side route guard. */
export const listImagePools = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ persona_id: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    const { data: allowed, error } = await context.supabase.rpc("is_persona_admin", { _user_id: context.userId });
    if (error || !allowed) throw new Error("forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin.from("persona_image_moments")
      .select("id, persona_id, category, image_url, caption_hint, times_shown")
      .order("created_at", { ascending: false }).limit(2000);
    if (data.persona_id) query = query.eq("persona_id", data.persona_id);
    const [persona, shared] = await Promise.all([
      query,
      supabaseAdmin.from("shared_image_moments")
        .select("id, category, image_url, caption_hint, active")
        .order("created_at", { ascending: false }).limit(2000),
    ]);
    if (persona.error || shared.error) throw new Error("pool_unavailable");
    return { persona: persona.data ?? [], shared: shared.data ?? [] };
  });

export const mutateImagePool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.discriminatedUnion("action", [
    z.object({ action: z.literal("insert"), source: z.enum(["persona", "shared"]), persona_id: z.string().uuid().optional(), category: z.string().trim().min(1).max(100), image_url: z.string().min(1).max(2000), caption_hint: z.string().max(500) }),
    z.object({ action: z.literal("delete"), source: z.enum(["persona", "shared"]), id: z.string().uuid() }),
  ]))
  .handler(async ({ data, context }) => {
    const { data: allowed, error } = await context.supabase.rpc("is_persona_admin", { _user_id: context.userId });
    if (error || !allowed) throw new Error("forbidden");
    if (data.action === "insert" && data.source === "persona" && !data.persona_id) throw new Error("invalid_persona");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const table = data.source === "persona" ? "persona_image_moments" : "shared_image_moments";
    if (data.action === "delete") {
      const { error: removeError } = await supabaseAdmin.from(table).delete().eq("id", data.id);
      if (removeError) throw new Error("pool_update_failed");
      return null;
    }
    const payload = { category: data.category, image_url: data.image_url, caption_hint: data.caption_hint };
    const result = data.source === "persona"
      ? await supabaseAdmin.from("persona_image_moments").insert({ ...payload, persona_id: data.persona_id ?? null }).select("id, image_url, caption_hint").single()
      : await supabaseAdmin.from("shared_image_moments").insert(payload).select("id, image_url, caption_hint").single();
    const { data: row, error: insertError } = result;
    if (insertError) throw new Error("pool_update_failed");
    return row;
  });