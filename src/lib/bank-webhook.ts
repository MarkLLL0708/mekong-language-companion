import { z } from "zod";

export const BANK_ACCOUNT = "101888586345";
/** Disabled integration is an unavailable endpoint, not an application outage.
 * Never acknowledge delivery as successful: the provider must retain/retry it.
 */
export function disabledWebhookResponse() {
  return Response.json({ success: false, code: "webhook_not_configured" }, {
    status: 404, headers: { "Cache-Control": "no-store" },
  });
}
export const sepayTransactionSchema = z.object({
  id: z.number().int().positive().safe(),
  accountNumber: z.string().min(1).max(40),
  transferType: z.enum(["in", "out"]),
  transferAmount: z.number().int().nonnegative().safe(),
  content: z.string().max(4000),
});

/** Fixed-size digests avoid timing differences from different token lengths. */
export async function verifySePayToken(authorization: string | null, secret: string) {
  if (!authorization || !secret || !authorization.startsWith("Apikey ")) return false;
  const encode = new TextEncoder();
  const [actual, expected] = await Promise.all([
    crypto.subtle.digest("SHA-256", encode.encode(authorization.slice(7))),
    crypto.subtle.digest("SHA-256", encode.encode(secret)),
  ]);
  const a = new Uint8Array(actual), b = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return difference === 0;
}

export function extractOrderCode(content: string): string | null {
  const matches = [...content.toUpperCase().matchAll(/(?<![A-Z0-9])(TG[A-F0-9]{16})(?![A-Z0-9])/g)];
  return matches.length === 1 ? matches[0]?.[1] ?? null : null;
}

export const MAX_WEBHOOK_BYTES = 64 * 1024;
export async function readWebhookBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("empty_body");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_WEBHOOK_BYTES) { await reader.cancel(); throw new Error("body_too_large"); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
export type SePayEnv = { enabled?: string | undefined; provider?: string | undefined; token?: string | undefined };
export type SePayTransaction = z.infer<typeof sepayTransactionSchema>;

/** Full notification pipeline: config gate -> secret check -> strict payload -> processor. */
export async function handleSePayNotification(request: Request, env: SePayEnv, process: (tx: SePayTransaction) => Promise<void>) {
  if (env.enabled !== "true" || env.provider !== "sepay" || !env.token) return disabledWebhookResponse();
  if (!await verifySePayToken(request.headers.get("authorization"), env.token)) {
    return Response.json({ success: false }, { status: 401 });
  }
  let transaction: SePayTransaction;
  try {
    transaction = sepayTransactionSchema.parse(JSON.parse(await readWebhookBody(request)));
  } catch {
    return Response.json({ success: false }, { status: 400 });
  }
  try {
    await process(transaction);
    return Response.json({ success: true });
  } catch {
    return Response.json({ success: false }, { status: 500 });
  }
}

export type PendingClaim = { order_code: string; amount_vnd: number; status: "pending" | "confirmed" };
/** Mirrors the database matching rule: one exact order code, exact amount, incoming to our account, pending only. */
export function matchTransaction(tx: SePayTransaction, claims: PendingClaim[]): PendingClaim | null {
  if (tx.transferType !== "in" || tx.accountNumber !== BANK_ACCOUNT) return null;
  const code = extractOrderCode(tx.content);
  const claim = code ? claims.find((c) => c.order_code === code) : undefined;
  if (!claim || claim.status !== "pending" || claim.amount_vnd !== tx.transferAmount) return null;
  return claim;
}
