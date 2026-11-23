import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type SendGiftResult = { ok: true; balance: number } | { ok: false; reason: "insufficient"; balance: number; needed: number };

export const getGiftWallet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("credit_wallets").select("balance").eq("user_id", context.userId).maybeSingle();
    return { balance: data?.balance ?? 0 };
  });

export const sendCallGift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ companion_id: z.string().uuid(), gift_id: z.string().regex(/^[fm]_[a-z]+$/) }).parse(input))
  .handler(async ({ data, context }): Promise<SendGiftResult> => {
    // The database checks ownership, gift/gender match and balance, then deducts atomically.
    const { data: result, error } = await context.supabase.rpc("send_call_gift", { _companion_id: data.companion_id, _gift_id: data.gift_id });
    if (error) throw new Error("gift_failed");
    return result as unknown as SendGiftResult;
  });

export type SendReactionResult =
  | { ok: true; free_left: number; charged: number; balance: number }
  | { ok: false; reason: "insufficient"; free_left: number; balance: number; needed: number };

export const sendChatReaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ companion_id: z.string().uuid(), emoji: z.string().min(1).max(8) }).parse(input))
  .handler(async ({ data, context }): Promise<SendReactionResult> => {
    // The database applies the 10-free-per-day allowance, then deducts 1 credit atomically.
    const { data: result, error } = await context.supabase.rpc("send_chat_reaction", { _companion_id: data.companion_id, _emoji: data.emoji });
    if (error) throw new Error("reaction_failed");
    return result as unknown as SendReactionResult;
  });

export const getReactionAllowance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
    const { data } = await context.supabase.from("chat_reaction_usage").select("used").eq("user_id", context.userId).eq("day", today).maybeSingle();
    return { free_left: Math.max(0, 10 - (data?.used ?? 0)) };
  });
