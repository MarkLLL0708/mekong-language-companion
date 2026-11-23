import { after, test } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";

const url = process.env["SUPABASE_DB_URL"];
if (!url) throw new Error("SUPABASE_DB_URL required for payment integration tests");
const db = postgres(process.env["PAYMENT_TEST_DB_URL"] ?? url, { max: 1, prepare: false });
after(async () => { await db.end(); });
const [access] = await db`SELECT has_function_privilege(current_user,'public.process_bank_transaction(text,text,text,bigint,text,text)','EXECUTE') AS allowed`;
const executionOptions = { skip: access?.['allowed'] ? false : "Available test connection cannot execute privileged payment functions; use a service-role-capable PAYMENT_TEST_DB_URL" };

async function fixture(run: (sql: postgres.TransactionSql, id: string, claim: string, code: string) => Promise<void>, tier = "video_pass", amount = 349000) {
  const rollback = new Error("rollback_fixture");
  try {
    await db.begin(async sql => {
      const id = crypto.randomUUID(), claim = crypto.randomUUID();
      const code = "TG" + crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
      await sql`INSERT INTO public.profiles(id) VALUES(${id})`;
      await sql`INSERT INTO public.payment_claims(id,user_id,order_code,pack_type,amount_vnd,duration_days) VALUES(${claim},${id},${code},${tier},${amount},30)`;
      await run(sql, id, claim, code);
      throw rollback;
    });
  } catch (error) { if (error !== rollback) throw error; }
}

for (const [tier, amount] of [["video_pass", 349000], ["intimate_pass", 499000]] as const) {
  test(`${tier}: exact payment activates a 30-day pass once; replay is deduplicated`, executionOptions, async () => {
    await fixture(async (sql, id, claim, code) => {
      const tx = crypto.randomUUID();
      const [first] = await sql`SELECT public.process_bank_transaction('sepay',${tx},'101888586345',${amount},${code},'in') AS result`;
      assert.equal(first?.['result'], "confirmed");
      const [profile] = await sql`SELECT plan_tier,extract(epoch from (plan_expires_at-plan_started_at))/86400 AS days FROM public.profiles WHERE id=${id}`;
      assert.equal(profile?.['plan_tier'], tier); assert.equal(Number(profile?.['days']), 30);
      const [second] = await sql`SELECT public.process_bank_transaction('sepay',${tx},'101888586345',${amount},${code},'in') AS result`;
      assert.equal(second?.['result'], "duplicate");
      const [again] = await sql`SELECT public.activate_payment_claim(${claim},'manual') AS changed`;
      assert.equal(again?.['changed'], false);
      const [count] = await sql`SELECT count(*)::int AS n FROM public.bank_transactions WHERE provider='sepay' AND transaction_id=${tx}`;
      assert.equal(count?.['n'], 1);
    }, tier, amount);
  });
}

test("wrong amount, garbled note and unrelated transfers remain for review without activating", executionOptions, async () => {
  await fixture(async (sql, id, claim, code) => {
    for (const [amount, content] of [[349001, code], [349000, code.slice(0, -1)], [349000, "unrelated transfer"]] as const) {
      const [result] = await sql`SELECT public.process_bank_transaction('sepay',${crypto.randomUUID()},'101888586345',${amount},${content},'in') AS result`;
      assert.equal(result?.['result'], "review");
    }
    const [row] = await sql`SELECT p.plan_tier,c.status FROM public.profiles p JOIN public.payment_claims c ON c.user_id=p.id WHERE c.id=${claim}`;
    assert.equal(row?.['plan_tier'], "free"); assert.equal(row?.['status'], "pending");
  });
});

test("outgoing or wrong-account transactions cannot activate passes", executionOptions, async () => {
  await fixture(async (sql, id, claim, code) => {
    for (const [account, direction] of [["101888586345", "out"], ["different-account", "in"]] as const) {
      const [result] = await sql`SELECT public.process_bank_transaction('sepay',${crypto.randomUUID()},${account},349000,${code},${direction}) AS result`;
      assert.equal(result?.['result'], "ignored");
    }
    const [row] = await sql`SELECT status FROM public.payment_claims WHERE id=${claim}`;
    assert.equal(row?.['status'], "pending");
  });
});

test("signed-out and ordinary users cannot execute privileged payment activation", async () => {
  const [row] = await db`SELECT
    has_function_privilege('anon','public.process_bank_transaction(text,text,text,bigint,text,text)','EXECUTE') AS anon_webhook,
    has_function_privilege('authenticated','public.process_bank_transaction(text,text,text,bigint,text,text)','EXECUTE') AS user_webhook,
    has_function_privilege('authenticated','public.activate_payment_claim(uuid,text,uuid,text)','EXECUTE') AS user_activate`;
  assert.equal(row?.['anon_webhook'], false); assert.equal(row?.['user_webhook'], false); assert.equal(row?.['user_activate'], false);
});