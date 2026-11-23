import { test } from "node:test";
import { strict as assert } from "node:assert";
import { chargeNextMinute, creditsToVnd, effectiveTier, INCLUDED_MINUTES } from "./plan-billing";
import { VIDEO_CREDIT_COST_PER_MINUTE } from "./tangpt-config";

const future = new Date(Date.now() + 86_400_000).toISOString();
const past = new Date(Date.now() - 1000).toISOString();

test("overage costs 16,000 VND per minute", () => {
  assert.equal(creditsToVnd(VIDEO_CREDIT_COST_PER_MINUTE), 16000);
});

test("Video Pass includes 15 minutes, then overage", () => {
  assert.equal(INCLUDED_MINUTES.video_pass, 15);
  assert.equal(chargeNextMinute("video_pass", 14).kind, "included");
  const d = chargeNextMinute("video_pass", 15);
  assert.equal(d.kind, "overage");
  assert.equal(creditsToVnd(d.overageCredits), 16000);
});

test("Intimate Pass includes 25 minutes, then overage", () => {
  assert.equal(chargeNextMinute("intimate_pass", 24).kind, "included");
  assert.equal(chargeNextMinute("intimate_pass", 25).kind, "overage");
});

test("free tier is blocked after 5 minutes, never billed overage", () => {
  assert.equal(chargeNextMinute("free", 4).kind, "included");
  assert.equal(chargeNextMinute("free", 5).kind, "blocked");
});

test("expired pass counts as free", () => {
  assert.equal(effectiveTier({ plan_tier: "intimate_pass", plan_expires_at: future }), "intimate_pass");
  assert.equal(effectiveTier({ plan_tier: "intimate_pass", plan_expires_at: past }), "free");
  assert.equal(effectiveTier({ plan_tier: "video_pass", plan_expires_at: null }), "free");
});
