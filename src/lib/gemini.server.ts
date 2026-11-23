type Turn = { role: "user" | "assistant"; content: string; image?: string };
type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

async function imagePart(image: string): Promise<Part | null> {
  const dataUrl = /^data:([^;]+);base64,(.+)$/.exec(image);
  if (dataUrl) return { inline_data: { mime_type: dataUrl[1]!, data: dataUrl[2]! } };
  if (!/^https:\/\//.test(image)) return null;
  const response = await fetch(image);
  if (!response.ok) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { inline_data: { mime_type: response.headers.get("content-type") ?? "image/jpeg", data: btoa(binary) } };
}

const LIVE_NOTE = "\n\nTHỜI SỰ: Bạn có thể tra Google cho chuyện đang diễn ra (bóng đá, phim, nhạc, thời tiết, trend). Nói như người vừa xem tin, tự nhiên, không trích nguồn, không dán link.";

const GOOGLE_PHOTO_TIMEOUT_MS = 8_000;
// After Google stalls or is overloaded, skip it for a few minutes so every message isn't delayed by a timeout.
const GOOGLE_COOLDOWN_MS = 3 * 60_000;
const googleCooldownUntil = new Map<string, number>(); // per model: one busy model shouldn't block the others
const GOOGLE_TEXT_TIMEOUT_MS = 18_000;
const GOOGLE_FALLBACK_STATUSES = [401, 403, 429];

/** Calls Google AI Studio directly with the project's own GEMINI_API_KEY. */
export async function askGemini(lovableKey: string, model: string, system: string, turns: Turn[]) {
  const key = process.env["GEMINI_API_KEY"];
  if (!key || (Date.now() < (googleCooldownUntil.get(model) ?? 0) && lovableKey)) return askGeminiViaGateway(lovableKey, model, system, turns);
  const googleModel = model.replace(/^google\//, "");
  const contents = await Promise.all(turns.map(async (turn) => {
    const parts: Part[] = [];
    if (turn.role === "user" && turn.image) {
      const part = await imagePart(turn.image);
      if (part) parts.push(part);
    }
    parts.push({ text: turn.content || (turn.image ? "(người dùng gửi ảnh, không kèm chữ)" : "...") });
    return { role: turn.role === "assistant" ? "model" : "user", parts };
  }));
  const photoTurn = Boolean(turns[turns.length - 1]?.image);
  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${googleModel}:generateContent`, {
    method: "POST",
    // Google sometimes stalls under load; give up early and answer through the gateway instead.
    signal: AbortSignal.timeout(photoTurn ? GOOGLE_PHOTO_TIMEOUT_MS : GOOGLE_TEXT_TIMEOUT_MS),
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    // Google Search grounding lets the character know today's news, scores, weather and trends.
    // Photo turns skip search: it adds latency and isn't needed to look at a picture.
    body: JSON.stringify(turns[turns.length - 1]?.image
      ? { systemInstruction: { parts: [{ text: system }] }, contents }
      : { systemInstruction: { parts: [{ text: system + LIVE_NOTE }] }, contents, tools: [{ googleSearch: {} }] }),
    });
  } catch (error) {
    console.error("gemini chat unreachable or slow", error instanceof Error ? error.name : error);
    googleCooldownUntil.set(model, Date.now() + GOOGLE_COOLDOWN_MS);
    if (lovableKey) return askGeminiViaGateway(lovableKey, model, system, turns);
    throw error;
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("gemini chat error", response.status, detail.slice(0, 300));
    // Quota/billing/permission problems on the Google account fall back to the built-in gateway so chat keeps working.
    // Overload (5xx) also falls back, so a busy Google model never leaves the user waiting.
    if (response.status >= 500 || response.status === 429) googleCooldownUntil.set(model, Date.now() + GOOGLE_COOLDOWN_MS);
    if ((GOOGLE_FALLBACK_STATUSES.includes(response.status) || response.status >= 500) && lovableKey) return askGeminiViaGateway(lovableKey, model, system, turns);
    throw new Error(`Gemini returned ${response.status}`);
  }
  const payload = (await response.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const candidate = payload.candidates?.[0];
  const text = (candidate?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  if (!text.trim() || candidate?.finishReason === "SAFETY") throw new Error("Gemini returned no answer or declined this request.");
  return text;
}

async function askGeminiViaGateway(apiKey: string, model: string, system: string, turns: Turn[]) {
  const { streamText } = await import("ai");
  const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
  const provider = createLovableAiGatewayProvider(apiKey, undefined, { baseURL: "https://ai.gateway.lovable.dev/v1" });
  const result = streamText({
    model: provider(model),
    system,
    messages: turns.map((turn) => turn.role === "user" && turn.image
      ? { role: "user" as const, content: [{ type: "image" as const, image: turn.image }, { type: "text" as const, text: turn.content || "(người dùng gửi ảnh, không kèm chữ)" }] }
      : { role: turn.role, content: turn.content || "..." }),
    maxRetries: 0,
  });
  let text = "";
  for await (const part of result.fullStream) {
    if (part.type === "error") throw part.error;
    if (part.type === "text-delta") text += part.text;
  }
  if ((await result.finishReason) === "content-filter" || !text.trim()) throw new Error("Gemini returned no answer or declined this request.");
  return text;
}
