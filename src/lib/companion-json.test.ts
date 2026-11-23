import { test } from "node:test";
import { strict as assert } from "node:assert";
import { withCompanionJsonRetry } from "./companion-json";
import { COMPANION_MODEL, COMPARE_MODELS, TEST_MODEL_OVERRIDE } from "./tangpt-config";

const parse = (raw: string) => {
  try { return JSON.parse(raw) as { messages: { text: string }[] }; } catch { return null; }
};

test("the companion default runs Gemini 3.5 Flash on the project's own Google key", () => {
  assert.equal(COMPANION_MODEL, "google/gemini-3.5-flash");
  assert.ok(COMPARE_MODELS.includes(COMPANION_MODEL));
  assert.equal(TEST_MODEL_OVERRIDE, null);
});
test("valid JSON is returned without an additional generation", async () => {
  let calls = 0;
  const result = await withCompanionJsonRetry(async () => { calls++; return '{"messages":[{"text":"ừ"}]}'; }, parse);
  assert.equal(calls, 1);
  assert.equal(result.parsed?.messages[0]?.text, "ừ");
  assert.equal(result.retried, false);
});
test("invalid JSON gets exactly one repair attempt", async () => {
  const repairs: boolean[] = [];
  const result = await withCompanionJsonRetry(async (repair) => {
    repairs.push(repair);
    return repair ? '{"messages":[{"text":"thế á"}]}' : "not JSON";
  }, parse);
  assert.deepEqual(repairs, [false, true]);
  assert.equal(result.parsed?.messages[0]?.text, "thế á");
});
test("two malformed outputs never trigger a third generation", async () => {
  let calls = 0;
  const result = await withCompanionJsonRetry(async () => { calls++; return "bad"; }, parse);
  assert.equal(calls, 2);
  assert.equal(result.parsed, null);
});
test("provider errors and empty refusals never trigger JSON repair", async () => {
  let calls = 0;
  await assert.rejects(withCompanionJsonRetry(async () => { calls++; throw new Error("denied"); }, parse), /denied/);
  assert.equal(calls, 1);
  const result = await withCompanionJsonRetry(async () => "", parse);
  assert.equal(result.retried, false);
});