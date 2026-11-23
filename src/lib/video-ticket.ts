// Short-lived signed tickets that let the browser open the Vidu signaling
// WebSocket through our proxy without ever seeing the Vidu API key.
// No secrets at module scope — the secret is passed in by callers.

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Ticket valid for 10 minutes: "<liveId>.<expiryMs>.<hmac>". */
export async function makeWsTicket(liveId: string, secret: string): Promise<string> {
  const exp = Date.now() + 10 * 60 * 1000;
  const sig = await hmacHex(secret, `${liveId}.${exp}`);
  return `${liveId}.${exp}.${sig}`;
}

/** Returns the liveId when the ticket is genuine and unexpired, else null. */
export async function verifyWsTicket(ticket: string, secret: string): Promise<string | null> {
  const parts = ticket.split(".");
  if (parts.length !== 3) return null;
  const [liveId = "", exp = "", sig = ""] = parts;
  if (!liveId || !/^\d+$/.test(exp) || !/^[0-9a-f]{64}$/.test(sig)) return null;
  if (Number(exp) < Date.now()) return null;
  const expected = await hmacHex(secret, `${liveId}.${exp}`);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? liveId : null;
}
