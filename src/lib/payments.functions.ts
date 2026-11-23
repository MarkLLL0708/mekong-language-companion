import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getPaymentAutomation = createServerFn({ method: "GET" }).handler(() => ({
  enabled: process.env["BANK_WEBHOOK_ENABLED"] === "true" && process.env["BANK_WEBHOOK_PROVIDER"] === "sepay" && Boolean(process.env["BANK_WEBHOOK_TOKEN"]),
}));

export const createPaymentClaim = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ pack_type: z.enum(["video_pass", "intimate_pass", "credits_50", "credits_110", "credits_230", "credits_600"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: claim, error } = await context.supabase.rpc("create_payment_claim", { _pack_type: data.pack_type });
    if (error) throw new Error("payment_claim_failed");
    return claim;
  });

export const listPaymentClaims = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error: authError } = await context.supabase.rpc("is_persona_admin", { _user_id: context.userId });
    if (authError || !allowed) throw new Error("forbidden");
    const [claims, transactions] = await Promise.all([
      context.supabase.from("payment_claims").select("*").order("created_at", { ascending: false }).limit(100),
      context.supabase.from("bank_transactions").select("*").order("received_at", { ascending: false }).limit(100),
    ]);
    if (claims.error || transactions.error) throw new Error("payment_list_failed");
    return { claims: claims.data, transactions: transactions.data };
  });

export const confirmPaymentClaim = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ claim_id: z.string().uuid(), note: z.string().trim().min(3).max(500) }).parse(input))
  .handler(async ({ data, context }) => {
    // The database repeats the role check and locks the claim before activation.
    const { data: changed, error } = await context.supabase.rpc("confirm_payment_claim", { _claim_id: data.claim_id, _note: data.note });
    if (error) throw new Error("payment_confirmation_failed");
    return { changed };
  });