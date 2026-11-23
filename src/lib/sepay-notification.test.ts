import { test } from "node:test";
import assert from "node:assert/strict";
import { handleSePayNotification, matchTransaction, type PendingClaim, type SePayTransaction } from "./bank-webhook";

const SECRET = "unit-test-secret";
const env = { enabled: "true", provider: "sepay", token: SECRET };
const tx = (over: Partial<SePayTransaction> = {}): SePayTransaction => ({ id: 101, accountNumber: "101888586345", transferType: "in", transferAmount: 499000, content: "TANGPT TG0123456789ABCDEF", ...over });
const req = (body: unknown, auth: string | null = `Apikey ${SECRET}`) =>
  new Request("https://x.test/api/public/bank-transfer", { method: "POST", headers: auth ? { authorization: auth } : {}, body: JSON.stringify(body) });

test("missing credentials: notification is refused and nothing is processed", async () => {
  for (const bad of [{}, { ...env, token: "" }, { ...env, enabled: "false" }, { ...env, provider: "casso" }]) {
    let called = false;
    const res = await handleSePayNotification(req(tx()), bad, async () => { called = true; });
    assert.equal(res.status, 404);
    assert.equal(called, false);
  }
});

test("only the configured secret is accepted", async () => {
  let calls = 0;
  const run = (auth: string | null) => handleSePayNotification(req(tx(), auth), env, async () => { calls++; });
  assert.equal((await run("Apikey wrong")).status, 401);
  assert.equal((await run(null)).status, 401);
  assert.equal((await run(`Bearer ${SECRET}`)).status, 401);
  assert.equal(calls, 0);
  assert.equal((await run(`Apikey ${SECRET}`)).status, 200);
  assert.equal(calls, 1);
});

test("exact payment amount is required", () => {
  const claims: PendingClaim[] = [{ order_code: "TG0123456789ABCDEF", amount_vnd: 499000, status: "pending" }];
  assert.ok(matchTransaction(tx(), claims));
  assert.equal(matchTransaction(tx({ transferAmount: 498999 }), claims), null);
  assert.equal(matchTransaction(tx({ transferAmount: 500000 }), claims), null);
  assert.equal(matchTransaction(tx({ transferType: "out" }), claims), null);
});

test("duplicate events activate a pass only once", async () => {
  const claims: PendingClaim[] = [{ order_code: "TG0123456789ABCDEF", amount_vnd: 499000, status: "pending" }];
  const seen = new Set<number>(); let activations = 0;
  const processor = async (t: SePayTransaction) => {
    if (seen.has(t.id)) return; seen.add(t.id);
    const claim = matchTransaction(t, claims);
    if (claim) { claim.status = "confirmed"; activations++; }
  };
  for (let i = 0; i < 3; i++) assert.equal((await handleSePayNotification(req(tx()), env, processor)).status, 200);
  await handleSePayNotification(req(tx({ id: 102 })), env, processor); // new event id, already-confirmed claim
  assert.equal(activations, 1);
});
