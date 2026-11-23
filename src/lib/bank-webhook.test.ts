import { test } from "node:test";
import assert from "node:assert/strict";
import { disabledWebhookResponse, extractOrderCode, sepayTransactionSchema, verifySePayToken, readWebhookBody, MAX_WEBHOOK_BYTES } from "./bank-webhook";

test("unconfigured webhook rejects delivery without reporting a server outage or acknowledging payment", async () => {
  const response = disabledWebhookResponse();
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { success: false, code: "webhook_not_configured" });
});

test("SePay accepts only its configured Apikey authorization token", async () => {
  assert.equal(await verifySePayToken("Apikey test-token", "test-token"), true);
  assert.equal(await verifySePayToken("Apikey wrong-token", "test-token"), false);
  assert.equal(await verifySePayToken("Bearer test-token", "test-token"), false);
  assert.equal(await verifySePayToken(null, "test-token"), false);
  assert.equal(await verifySePayToken("Apikey ", ""), false);
});
test("garbled or ambiguous order codes cannot be guessed", () => {
  assert.equal(extractOrderCode("payment TG0123456789ABCDEF"), "TG0123456789ABCDEF");
  assert.equal(extractOrderCode("TG0123456789ABCDE"), null);
  assert.equal(extractOrderCode("XTG0123456789ABCDEF"), null);
  assert.equal(extractOrderCode("TG0123456789ABCDEF0"), null);
  assert.equal(extractOrderCode("TG0123456789ABCDEF TG0123456789ABCDEF"), null);
});
test("amount is an integer VND value, not a loosely coerced string", () => {
  const tx = { id: 1, accountNumber: "101888586345", transferType: "in", transferAmount: 349000, content: "TG0123456789ABCDEF" };
  assert.equal(sepayTransactionSchema.parse(tx).transferAmount, 349000);
  assert.equal(sepayTransactionSchema.safeParse({ ...tx, transferAmount: "349000" }).success, false);
  assert.equal(sepayTransactionSchema.safeParse({ ...tx, transferAmount: -1 }).success, false);
});
test("oversized webhook bodies are rejected", async () => {
  await assert.rejects(readWebhookBody(new Request("https://example.test", { method: "POST", body: "x".repeat(MAX_WEBHOOK_BYTES + 1) })), /body_too_large/);
});