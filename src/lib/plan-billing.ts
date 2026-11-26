import { PAYWALL_OFF } from "./test-mode";
// Pure plan/minute billing rules (no I/O) so they can be unit-tested.
import { VIDEO_CALL_FREE_MINUTES_PER_MONTH, VIDEO_CREDIT_COST_PER_MINUTE, VND_PER_CREDIT } from "./tangpt-config";

export type PlanTier = "free" | "video_pass" | "intimate_pass";

/** Video minutes included per 30-day pass period. Mirrors credit_packs.included_video_minutes. */
export const INCLUDED_MINUTES: Record<PlanTier, number> = {
  free: VIDEO_CALL_FREE_MINUTES_PER_MONTH,
  video_pass: 15,
  intimate_pass: 25,
};

export type PlanProfile = {
  plan_tier?: string | null;
  plan_expires_at?: string | null;
  plan_started_at?: string | null;
  subscription_status?: string | null;
};

/** Active tier at `now`; expired passes fall back to free even before the daily job runs. */
export function effectiveTier(profile: PlanProfile | null | undefined, now: Date = new Date()): PlanTier {
  if (PAYWALL_OFF) return "intimate_pass";
  const tier = profile?.plan_tier;
  if ((tier === "video_pass" || tier === "intimate_pass") && profile?.plan_expires_at && new Date(profile.plan_expires_at) > now) return tier;
  if (profile?.subscription_status === "pro") return "intimate_pass"; // legacy manual activation
  return "free";
}

/** Start of the window used to count minutes: pass start for paid tiers, calendar month (UTC) for free. */
export function usageWindowStart(tier: PlanTier, profile: PlanProfile | null | undefined, now: Date = new Date()): Date {
  if (tier !== "free" && profile?.plan_started_at) return new Date(profile.plan_started_at);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export type MinuteDecision =
  | { kind: "included"; overageCredits: 0 }
  | { kind: "overage"; overageCredits: number }
  | { kind: "blocked"; overageCredits: 0 };

/** Decide how the next call minute is billed, given minutes already used in the window. */
export function chargeNextMinute(tier: PlanTier, usedMinutes: number): MinuteDecision {
  if (usedMinutes < INCLUDED_MINUTES[tier]) return { kind: "included", overageCredits: 0 };
  if (tier === "free") return { kind: "blocked", overageCredits: 0 };
  return { kind: "overage", overageCredits: VIDEO_CREDIT_COST_PER_MINUTE };
}

export function creditsToVnd(credits: number): number {
  return credits * VND_PER_CREDIT;
}
