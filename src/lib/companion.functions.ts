import { PAYWALL_OFF } from "./test-mode";
import { scenarioById } from "./chat-extras";
import { firstSecondHint, listenModePrompt } from "./shendeng";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { routineFor } from "./persona-routine";
import { COMPANION_MODEL, COMPARE_MODELS, FAST_MODEL, TEST_MODEL_OVERRIDE, WELCOME_BACK_HOURS } from "./tangpt-config";
import { ADMIN_USER_IDS } from "./tangpt-admin";
import { COMPANION_JSON_REPAIR, withCompanionJsonRetry } from "./companion-json";
import { buildSystemPrompt, intimateModePrompt, IMAGE_CAPTION_PROMPT, IMAGE_TURN_INSTRUCTION, type Continuity, type CompanionPersona, type EngineState, type TextingHabits } from "./companion.prompt";

export type CompanionInput = { companion_id: string; message?: string; mode?: "chat" | "welcome_back"; image_data?: string; model_override?: string; scenario?: string; reminder_note?: string; listen_mode?: string };

const DEFAULT_MODEL = COMPANION_MODEL;
export type CompanionBubble = { text: string; delay_ms: number; image_url?: string; caption_hint?: string };
export type CompanionPayload = { reply: string; messages: CompanionBubble[] };


const FREE_DAILY_MESSAGES = 30;
const HISTORY_LIMIT = 30;
const TEST_DAILY_MESSAGES = 100;
const MEMORY_LIMIT = 40;
const MEMORY_EVERY = 6;
const SUMMARY_EVERY = 20;
const REMEMBER_TRIGGERS = ["nhớ nhé", "nhớ giúp", "remember"];
const CATEGORIES = ["basic", "work", "interests", "plans", "people", "preferences", "events"];

export class CompanionError extends Error {
  constructor(public code: "limit_reached" | "age_not_confirmed" | "not_found" | "missing_key" | "ai_unavailable" | "rate_limited" | "credits") {
    super(code);
  }
}

export type Turn = { role: "user" | "assistant"; content: string; image?: string };

const IMAGE_PREFIX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function safeImage(value: unknown): string | null {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw || !IMAGE_PREFIX.test(raw)) return null;
  // ~8 MB nhị phân sau khi base64 hoá
  if (raw.length > 12_000_000) return null;
  return raw;
}

/** Claude via native /v1/messages; same inputs, same errors, returns raw text. */
async function askClaude(apiKey: string, model: string, system: string, turns: Turn[]): Promise<string> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}`, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model,
      max_tokens: 4000,
      stream: true,
      system,
      messages: turns.map((turn) => {
        if (turn.role === "user" && turn.image) {
          const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(turn.image);
          return {
            role: "user",
            content: [
              ...(match ? [{ type: "image", source: { type: "base64", media_type: match[1], data: match[2] } }] : []),
              { type: "text", text: turn.content || "(người dùng gửi ảnh, không kèm chữ)" },
            ],
          };
        }
        return { role: turn.role, content: turn.content || "..." };
      }),
    }),
  });
  if (!response.ok || !response.body) {
    const detail = response.body ? await response.text() : "";
    console.error("companion gateway error (claude)", model, response.status, detail);
    if (response.status === 429) throw new CompanionError("rate_limited");
    if (response.status === 402 || response.status === 403) throw new CompanionError("credits");
    throw new CompanionError("ai_unavailable");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let refused = false;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload) continue;
      try {
        const event = JSON.parse(payload) as { type?: string; delta?: { type?: string; text?: string; stop_reason?: string } };
        if (event.type === "content_block_delta" && event.delta?.type === "text_delta") text += event.delta.text ?? "";
        else if (event.type === "message_delta" && event.delta?.stop_reason === "refusal") refused = true;
        else if (event.type === "error") throw new CompanionError("ai_unavailable");
      } catch (error) { if (error instanceof CompanionError) throw error; }
    }
  }
  if (refused) throw new CompanionError("ai_unavailable");
  return text;
}

export async function askModel(apiKey: string, system: string, turns: Turn[], model: string = DEFAULT_MODEL): Promise<string> {
  if (model.startsWith("google/")) {
    const { askGemini } = await import("./gemini.server");
    return askGemini(apiKey, model, system, turns);
  }
  if (model.startsWith("anthropic/")) return askClaude(apiKey, model, system, turns);
  const response = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model,
      instructions: system,
      input: turns.map((turn) => ({
        role: turn.role,
        content: turn.role === "user" && turn.image
          ? [{ type: "input_image", image_url: turn.image }, { type: "input_text", text: turn.content || "(người dùng gửi ảnh, không kèm chữ)" }]
          : [{ type: turn.role === "user" ? "input_text" : "output_text", text: turn.content }],
      })),
      stream: true,
      store: false,
      reasoning: { effort: "low", summary: "auto" },
    }),
  });
  if (!response.ok || !response.body) {
    const detail = response.body ? await response.text() : "";
    console.error("companion gateway error", response.status, detail);
    if (response.status === 429) throw new CompanionError("rate_limited");
    if (response.status === 402 || response.status === 403) throw new CompanionError("credits");
    throw new CompanionError("ai_unavailable");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const event = JSON.parse(payload) as { type?: string; delta?: string; response?: { output_text?: string } };
        if (event.type === "response.output_text.delta" && typeof event.delta === "string") text += event.delta;
        else if (event.type === "response.completed" && !text && event.response?.output_text) text = event.response.output_text;
      } catch { /* keep-alive */ }
    }
  }
  return text;
}

function clean(reply: string) {
  return reply
    .replace(/[*#`_]/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join("\n")
    .trim();
}

/* ------------------------- human-like engine helpers ----------------------- */

const STAGE_THRESHOLDS = [0, 15, 40, 80, 150, 250];
const RECENT_IMAGE_WINDOW = 20;
type MomentRow = { id: string; category: string; image_url: string; caption_hint: string };
type PoolItem = MomentRow & { source: "persona" | "shared" };
const clamp = (value: number, min = 0, max = 100) => {
  const safeValue = Number.isFinite(value) ? value : 0;
  return Math.min(max, Math.max(min, Math.round(safeValue)));
};


function stageFor(score: number) {
  let stage = 0;
  STAGE_THRESHOLDS.forEach((threshold, index) => { if (score >= threshold) stage = index; });
  return stage;
}

function romanceCeilingForStage(stage: number) {
  return [2, 3, 4, 5, 6, 6][clamp(stage, 0, 5)] ?? 2;
}

function moodLabel(energy: number, affection: number) {
  if (energy < 35) return affection >= 60 ? "mệt nhưng ấm" : "mệt";
  if (energy > 75) return affection >= 60 ? "vui và quấn quýt" : "hào hứng";
  if (affection >= 70) return "ấm áp";
  if (affection < 25) return "hơi xa cách";
  return "neutral";
}

function bubblesFromText(text: string): CompanionBubble[] {
  return text.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 4)
    .map((line) => ({ text: line, delay_ms: Math.min(2500, Math.max(500, line.length * 45)) }));
}

type EngineOutput = {
  messages: CompanionBubble[];
  energyDelta: number;
  affectionDelta: number;
  imageCategory: string | null;
  relationshipDelta: number;
  romanceIntensityDelta: number;
};

function parseEngine(raw: string): EngineOutput | null {
  const parsed = parseJson(raw) as {
    messages?: { text?: string; delay_ms?: number }[];
    mood_delta?: { energy?: number; affection?: number };
    image_moment?: string | null;
    relationship_delta?: number;
    romance_intensity_delta?: number;
  } | null;
  if (!Array.isArray(parsed?.messages) || !parsed.messages.length) return null;
  const messages = parsed.messages
    .filter((item) => item && typeof item.text === "string")
    .map((item) => ({
      text: String(item.text ?? "").replace(/[*#`_]/g, "").trim(),
      delay_ms: clamp(Number(item.delay_ms ?? 900), 400, 2500),
    }))
    .filter((item) => item.text)
    .slice(0, 4);
  if (!messages.length) return null;
  const small = (value: unknown) => clamp(Number(value ?? 0), -5, 5);
  return {
    messages,
    energyDelta: small(parsed.mood_delta?.energy),
    affectionDelta: small(parsed.mood_delta?.affection),
    imageCategory: typeof parsed.image_moment === "string" && parsed.image_moment.trim() ? parsed.image_moment.trim() : null,
    relationshipDelta: clamp(Number(parsed.relationship_delta ?? 0), 0, 2),
    romanceIntensityDelta: clamp(Math.round(Number(parsed.romance_intensity_delta ?? 0)), -1, 2),
  };
}



const WEEKDAYS = ["Chủ nhật", "thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy"];

function vnNow() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const hour = Number.parseInt(get("hour"), 10) % 24;
  const partOfDay = hour < 5 ? "khuya" : hour < 11 ? "sáng" : hour < 13 ? "trưa" : hour < 18 ? "chiều" : hour < 23 ? "tối" : "khuya";
  return {
    weekday: WEEKDAYS[weekdayIndex < 0 ? 0 : weekdayIndex] ?? "hôm nay",
    date: `ngày ${get("day")}/${get("month")}/${get("year")}`,
    partOfDay: `${partOfDay} (${hour} giờ)`,
    hour,
    weekdayIndex,
  };
}

function gapText(last: string | null): string {
  if (!last) return "chưa có tin nhắn nào trước đây";
  const ms = Date.now() - new Date(last).getTime();
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${Math.max(minutes, 1)} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "hôm qua";
  return `${days} ngày trước`;
}

type MemoryRow = { id: string; fact: string; category: string; pinned: boolean };

function parseJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

const EXTRACT_PROMPT = `Bạn cập nhật bộ nhớ về người dùng cho một ứng dụng trò chuyện. Chỉ ghi những điều người dùng TỰ NÓI, ngắn gọn, mỗi ý một dòng, tiếng Việt: tên gọi, nghề nghiệp, nơi ở, sở thích, thói quen, kế hoạch sắp tới (kèm ngày nếu có), người thân và bạn bè họ hay nhắc, món ăn thích, điều họ dặn bạn nhớ.

KHÔNG BAO GIỜ ghi: sức khỏe thể chất hoặc tâm lý, xu hướng tình dục hay bản dạng giới, tôn giáo, chính trị, thu nhập hay số tiền, nợ nần, số căn cước, số thẻ, mật khẩu, địa chỉ nhà, số điện thoại, chuyện phạm pháp, chuyện bị xâm hại, ý định tự làm hại bản thân, thông tin về trẻ em, hay chi tiết nhạy cảm của người khác. Không suy đoán, không kết luận về tính cách.

Nếu thông tin mới mâu thuẫn với thông tin cũ, cập nhật thông tin cũ. Gộp các ý trùng nhau. Tối đa 60 ý. Bỏ những kế hoạch đã qua.

Chỉ trả về JSON hợp lệ: {"add":[{"fact":"...","category":"basic|work|interests|plans|people|preferences|events"}],"update":[{"id":"...","fact":"..."}],"delete":["id"]}`;

const SUMMARY_PROMPT = `Bạn viết lại bản tóm tắt cuộc trò chuyện cho một ứng dụng nhắn tin. Gộp bản tóm tắt cũ với các tin nhắn mới thành một bản tóm tắt tiếng Việt tối đa 200 từ: hai người nói chuyện với nhau kiểu gì, những câu đùa quen thuộc, các chủ đề đã bàn. Thêm một dòng cuối bắt đầu bằng "Nhịp cảm xúc:" ghi ngắn cách người dùng thích được đối xử khi mệt hay buồn (thích được trêu, được nghe im lặng, hay được khen cụ thể), thói quen giao tiếp dễ thấy (hay im khi căng thẳng, hay đùa khi ngại) và chủ đề họ dễ chạnh lòng — chỉ dựa trên điều họ nói hoặc phản ứng rõ ràng, không chẩn đoán, không gọi tên bệnh. Không ghi sức khỏe, tâm lý, xu hướng tính dục, tôn giáo, chính trị, tiền bạc, giấy tờ, địa chỉ, số điện thoại hay chuyện nhạy cảm của người khác. Chỉ trả về phần tóm tắt.`;

export const companionReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: CompanionInput) => data)
  .handler(async ({ data, context }): Promise<CompanionPayload> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new CompanionError("missing_key");
    const { supabase, userId } = context;
    const welcomeBack = data.mode === "welcome_back";
    const scenarioPrompt = scenarioById(typeof data.scenario === "string" ? data.scenario : null).prompt;
    const reminderNote = typeof data.reminder_note === "string" ? data.reminder_note.slice(0, 200).replace(/[\r\n]+/g, " ").trim() : "";

    const profileP = Promise.resolve(supabase
      .from("profiles")
      .select("age_confirmed, subscription_status, gender, user_gender, default_target_gender")
      .eq("id", userId)
      .maybeSingle());
    const companionP = Promise.resolve(supabase
      .from("companions")
      .select("name, region, city, job, age_vibe, personality, persona_gender, persona_style, character_romance_style, address_self, address_other, user_gender, target_gender, memory_summary, mode, chat_language, last_message_at, welcome_enabled, persona_slug, emoji_signature, texting_habits, relationship_stage, relationship_score, romance_intensity, intimate_mode")
      .eq("id", data.companion_id)
      .maybeSingle());
    const [{ data: profile }, { data: companion }] = await Promise.all([profileP, companionP]);
    if (!profile?.age_confirmed) throw new CompanionError("age_not_confirmed");
    if (!companion) throw new CompanionError("not_found");

    // Only curated pools use privileged reads, after RLS confirms companion access.
    const { supabaseAdmin: poolReader } = await import("@/integrations/supabase/client.server");

    const lastAt = (companion as { last_message_at: string | null }).last_message_at ?? null;
    const empty: CompanionPayload = { reply: "", messages: [] };

    if (welcomeBack) {
      if (!reminderNote && (companion as { welcome_enabled: boolean }).welcome_enabled === false) return empty;
      if (!reminderNote && lastAt && Date.now() - new Date(lastAt).getTime() < WELCOME_BACK_HOURS * 3600000) return empty;
    }

    // Independent reads start together so a reply isn't held up by many round trips one after another.
    const personaSlug = (companion as { persona_slug?: string | null }).persona_slug ?? "";
    const historyP = Promise.resolve(supabase
      .from("companion_messages")
      .select("role, content, created_at")
      .eq("companion_id", data.companion_id)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT));
    const memoryP = Promise.resolve(supabase
      .from("companion_memories")
      .select("id, fact, category, pinned")
      .eq("companion_id", data.companion_id)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(MEMORY_LIMIT));
    const personaPoolP = (async () => {
      let personaId: string | null = null;
      if (personaSlug) {
        const { data: personaRow } = await supabase.from("personas").select("id").eq("slug", personaSlug).maybeSingle();
        personaId = (personaRow as { id: string } | null)?.id ?? null;
      }
      const momentFilter = personaId
        ? `companion_id.eq.${data.companion_id},persona_id.eq.${personaId}`
        : `companion_id.eq.${data.companion_id}`;
      const { data: momentRows } = await poolReader
        .from("persona_image_moments")
        .select("id, category, image_url, caption_hint")
        .or(momentFilter)
        .order("last_shown_at", { ascending: true, nullsFirst: true })
        .limit(40);
      return ((momentRows ?? []) as MomentRow[]).map((row) => ({ ...row, source: "persona" as const }));
    })().catch((error) => { console.error("persona pool read failed", error); return []; });
    const sharedP = Promise.resolve(poolReader
      .from("shared_image_moments")
      .select("id, category, image_url, caption_hint")
      .eq("active", true)
      .order("created_at", { ascending: true })
      .limit(200));
    const imageHistoryP = Promise.resolve(supabase
      .from("companion_image_history")
      .select("image_id, shown_at")
      .eq("companion_id", data.companion_id)
      .order("shown_at", { ascending: false })
      .limit(RECENT_IMAGE_WINDOW));
    const stateP = Promise.resolve(supabase
      .from("companion_emotional_state")
      .select("mood, energy, affection")
      .eq("companion_id", data.companion_id)
      .maybeSingle());

    if (!welcomeBack) {
      if (!PAYWALL_OFF && (profile.subscription_status ?? "free") !== "pro") {
        const since = new Date();
        since.setHours(0, 0, 0, 0);
        // Counted from the tamper-proof usage log (users cannot delete rows to reset it).
        const { count } = await supabase
          .from("usage_events")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("kind", "companion")
          .gte("created_at", since.toISOString());
        const dailyMessages = process.env["TEST_MODE"] === "true" ? TEST_DAILY_MESSAGES : FREE_DAILY_MESSAGES;
        if ((count ?? 0) >= dailyMessages) throw new CompanionError("limit_reached");
      }
      await supabase.rpc("record_usage", { _kind: "companion" });
    }

    const [{ data: history }, { data: memoryRows }] = await Promise.all([historyP, memoryP]);
    const memories = (memoryRows ?? []) as MemoryRow[];

    const turns: Turn[] = (history ?? [])
      .slice()
      .reverse()
      .map((row) => ({ role: row.role === "assistant" ? "assistant" : "user", content: row.content }));
    const message = (data.message ?? "").trim().slice(0, 1000);
    const image = welcomeBack ? null : safeImage(data.image_data);
    if (welcomeBack) turns.push({ role: "user", content: "[người dùng vừa mở lại cuộc trò chuyện]" });
    else {
      // Read titles of YouTube/TikTok/web links so the character reacts to what was actually shared.
      let linkNote = "";
      if (/https?:\/\//i.test(message)) {
        const { readLinks } = await import("./link-reader.server");
        const { linkContextNote } = await import("./link-reader");
        linkNote = linkContextNote(await readLinks(message));
      }
      turns.push({ role: "user", content: message + linkNote, ...(image ? { image } : {}) });
    }

    const clock = vnNow();
    const continuity: Continuity = {
      facts: memories.map((row) => row.fact),
      weekday: clock.weekday,
      date: clock.date,
      partOfDay: clock.partOfDay,
      gap: gapText(lastAt),
      welcomeBack,
      routine: routineFor((companion as { region: string }).region).promptVi,
    };

    // Trạng thái cảm xúc + kho ảnh khoảnh khắc của nhân vật
    const [personaPool, { data: sharedRows }, { data: historyRows }, { data: stateRow }] = await Promise.all([personaPoolP, sharedP, imageHistoryP, stateP]);
    const sharedPool = ((sharedRows ?? []) as MomentRow[]).map((row) => ({ ...row, source: "shared" as const }));
    // No curated moments yet: fall back to the character's own gallery photos as candid selfies.
    if (!personaPool.length && personaSlug) {
      const { data: gal } = await supabase.from("personas").select("gallery_urls").eq("slug", personaSlug).maybeSingle();
      for (const [i, url] of (((gal as { gallery_urls?: string[] } | null)?.gallery_urls) ?? []).entries()) {
        (personaPool as PoolItem[]).push({ id: `gallery-${personaSlug}-${i}`, category: "selfie", image_url: url, caption_hint: "", source: "persona" });
      }
    }
    const recentIds = ((historyRows ?? []) as { image_id: string | null }[])
      .map((row) => row.image_id)
      .filter((id): id is string => Boolean(id));
    const state = (stateRow as { mood: string; energy: number; affection: number } | null) ?? { mood: "neutral", energy: 70, affection: 40 };
    if (!stateRow) await supabase.from("companion_emotional_state").insert({ companion_id: data.companion_id });

    const score = (companion as { relationship_score?: number }).relationship_score ?? 0;
    const engine: EngineState = {
      habits: ((companion as { texting_habits?: TextingHabits }).texting_habits ?? {}) as TextingHabits,
      emoji: (companion as { emoji_signature?: string }).emoji_signature ?? "",
      mood: state.mood,
      energy: state.energy,
      affection: state.affection,
      stage: (companion as { relationship_stage?: number }).relationship_stage ?? stageFor(score),
      romanceIntensity: Math.min(
        (companion as { romance_intensity?: number }).romance_intensity ?? 0,
        romanceCeilingForStage((companion as { relationship_stage?: number }).relationship_stage ?? stageFor(score)),
      ),
      imageCategories: Array.from(new Set([...personaPool, ...sharedPool].map((item) => item.category).filter(Boolean))),
      ...(welcomeBack ? { proactive: true } : {}),
    };

    const baseSystem = buildSystemPrompt(
      companion as unknown as CompanionPersona,
      // Existing chats keep the framing they were created with; new ones follow the current profile choice.
      (companion as { user_gender?: string }).user_gender || profile.user_gender || profile.gender || "unspecified",
      continuity,
      engine,
    ) + intimateModePrompt((companion as { intimate_mode?: boolean }).intimate_mode)
      + (listenModePrompt(data.listen_mode) ? `\n\n${listenModePrompt(data.listen_mode)}` : "")
      + (welcomeBack && firstSecondHint(clock.weekdayIndex, clock.hour) ? `\n\nMỞ LỜI ĐÚNG KHOẢNH KHẮC: ${firstSecondHint(clock.weekdayIndex, clock.hour)}` : "")
      + (scenarioPrompt ? `\n\nNHẬP VAI (người dùng chọn): ${scenarioPrompt}` : "")
      + (reminderNote ? `\n\nLỜI NHẮC ĐẾN HẠN: người ấy từng nhờ bạn nhắc "${reminderNote}". Chủ động hỏi han, nhắc nhẹ nhàng và quan tâm đúng giọng của bạn, 1-2 tin ngắn, không trách móc.` : "")
      + "\n\nNHẮC VIỆC: Nếu người ấy nhờ nhắc việc gì, ứng dụng đã tự lưu vào mục Lời nhắc (biểu tượng lịch). Chỉ cần xác nhận vui vẻ là bạn sẽ nhắc.";
    const system = image ? `${baseSystem}\n\n${IMAGE_TURN_INSTRUCTION}` : baseSystem;
    // Model comparison: admin's own session override first, then the global config flag, else default.
    let replyModel = TEST_MODEL_OVERRIDE || (image ? FAST_MODEL : DEFAULT_MODEL);
    if (data.model_override && COMPARE_MODELS.includes(data.model_override)) {
      let isAdmin = ADMIN_USER_IDS.includes(userId);
      if (!isAdmin) {
        const { data: ok } = await supabase.rpc("is_persona_admin", { _user_id: userId });
        isAdmin = Boolean(ok);
      }
      if (isAdmin) replyModel = data.model_override;
    }
    // Memory caption runs alongside the reply instead of after it, so the user isn't kept waiting.
    const captionPromise: Promise<string> = image
      ? askModel(apiKey, IMAGE_CAPTION_PROMPT, [{ role: "user", content: message || "(không có chữ kèm theo)", image }], FAST_MODEL).catch((error) => { console.error("caption failed", error); return ""; })
      : Promise.resolve("");
    const useJsonRepair = replyModel.startsWith("anthropic/") || replyModel.startsWith("google/");
    const generated = useJsonRepair
      ? await withCompanionJsonRetry(
          (repair) => askModel(apiKey, system, repair ? [...turns, { role: "user", content: COMPANION_JSON_REPAIR }] : turns, replyModel),
          parseEngine,
        )
      : await askModel(apiKey, system, turns, replyModel).then((raw) => ({ raw, parsed: parseEngine(raw) }));
    const rawReply = generated.raw;
    const parsedEngine = generated.parsed;
    if (useJsonRepair && !parsedEngine) throw new CompanionError("ai_unavailable");
    const bubbles: CompanionBubble[] = parsedEngine?.messages ?? bubblesFromText(clean(rawReply));
    if (!bubbles.length) throw new CompanionError("ai_unavailable");

    if (parsedEngine?.imageCategory) {
      const wanted = parsedEngine.imageCategory.toLowerCase();
      const inCategory = (pool: PoolItem[]) => pool.filter((item) => item.category.toLowerCase() === wanted && item.image_url);
      // Ảnh có mặt nhân vật ưu tiên kho riêng; còn lại lấy từ kho dùng chung.
      const candidates = inCategory(personaPool).length ? inCategory(personaPool) : inCategory(sharedPool);
      const fresh = candidates.filter((item) => !recentIds.includes(item.id));
      const exhausted = candidates.length > 0 && fresh.length === 0;
      const usable = fresh.length ? fresh : candidates;
      const pick = usable.length ? usable[Math.floor(Math.random() * usable.length)] : null;
      if (exhausted) console.warn("image_pool_exhausted", { category: wanted, companion_id: data.companion_id });
      if (pick) {
        let url = pick.image_url;
        if (!url.startsWith("http") && !url.startsWith("/")) {
          const { data: signed } = await poolReader.storage.from("persona-media").createSignedUrl(url, 3600);
          url = signed?.signedUrl ?? "";
        }
        const last = bubbles[bubbles.length - 1];
        if (url && last) {
          last.image_url = url;
          if (pick.caption_hint) last.caption_hint = pick.caption_hint;
          if (!pick.id.startsWith("gallery-")) await supabase.from("companion_image_history").insert({
            companion_id: data.companion_id, image_source: pick.source, image_id: pick.id,
          });
          if (pick.source === "persona" && !pick.id.startsWith("gallery-")) await supabase.rpc("mark_image_moment_shown", { _moment_id: pick.id });
        }
      }
    }
    const reply = bubbles.map((bubble) => bubble.text).join("\n");

    // Không lưu bytes ảnh: chỉ lưu một chú thích ngắn để phục vụ trí nhớ.
    let stored = message;
    if (image) {
      let caption = "";
      caption = (await captionPromise).replace(/[*#`_\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
      if (!caption) caption = "ảnh: (không mô tả được)";
      if (!/^ảnh\s*:/i.test(caption)) caption = `ảnh: ${caption}`;
      stored = message ? `${caption} — ${message}` : caption;
    }

    const assistantRows = bubbles.map((bubble) => ({
      // Every row carries "via": in a multi-row insert, a missing column is sent as null, not its default.
      user_id: userId, companion_id: data.companion_id, role: "assistant", content: bubble.text, via: "text",
    }));
    const rows = welcomeBack
      ? assistantRows
      : [{ user_id: userId, companion_id: data.companion_id, role: "user", content: stored, via: image ? "image" : "text" }, ...assistantRows];
    const { error: saveError } = await supabase.from("companion_messages").insert(rows);
    if (saveError) console.error("companion message save failed", saveError.code, saveError.message);

    // Tâm trạng và mức gắn bó trôi nhẹ theo cuộc trò chuyện
    const energy = clamp(state.energy + (parsedEngine?.energyDelta ?? 0));
    const affection = clamp(state.affection + (parsedEngine?.affectionDelta ?? 0));
    const stateWrite = Promise.resolve(supabase.from("companion_emotional_state").upsert({
      companion_id: data.companion_id,
      energy, affection, mood: moodLabel(energy, affection), last_updated: new Date().toISOString(),
    }));

    const nextScore = score + (parsedEngine?.relationshipDelta ?? 0);
    const nextStage = stageFor(nextScore);
    const nextRomanceIntensity = Math.min(romanceCeilingForStage(nextStage), clamp(
      engine.romanceIntensity + (parsedEngine?.romanceIntensityDelta ?? 0),
      0,
      6,
    ));
    const lastBubble = bubbles[bubbles.length - 1]?.text ?? reply;
    const companionWrite = Promise.resolve(supabase
      .from("companions")
      .update({
        last_message_at: new Date().toISOString(),
        last_message_preview: lastBubble.slice(0, 60),
        relationship_score: nextScore,
        relationship_stage: nextStage,
        romance_intensity: nextRomanceIntensity,
      })
      .eq("id", data.companion_id));

    if (welcomeBack) { await Promise.all([stateWrite, companionWrite]); return { reply, messages: bubbles }; }

    const [, , { count: userCount }] = await Promise.all([stateWrite, companionWrite, supabase
      .from("companion_messages")
      .select("id", { count: "exact", head: true })
      .eq("companion_id", data.companion_id)
      .eq("role", "user")]);
    const userMessages = userCount ?? 0;
    const asked = REMEMBER_TRIGGERS.some((word) => message.toLowerCase().includes(word));
    if (asked || (userMessages > 0 && userMessages % MEMORY_EVERY === 0)) {
      try {
        const factsBlock = memories.length
          ? memories.map((row) => `${row.id} [${row.category}]${row.pinned ? " (ghim)" : ""}: ${row.fact}`).join("\n")
          : "(chưa có)";
        const recent = turns.slice(-12).map((turn) => `${turn.role === "user" ? "Người dùng" : "Nhân vật"}: ${turn.content}`).join("\n");
        const raw = await askModel(apiKey, EXTRACT_PROMPT, [
          { role: "user", content: `Các ý đang nhớ (kèm id):\n${factsBlock}\n\n12 tin nhắn gần nhất:\n${recent}` },
        ], FAST_MODEL);
        const parsed = parseJson(raw) as {
          add?: { fact?: string; category?: string }[];
          update?: { id?: string; fact?: string }[];
          delete?: string[];
        } | null;
        if (parsed) {
          const pinnedIds = new Set(memories.filter((row) => row.pinned).map((row) => row.id));
          const additions = (parsed.add ?? [])
            .filter((item) => typeof item.fact === "string" && item.fact.trim())
            .slice(0, 20)
            .map((item) => ({
              user_id: userId,
              companion_id: data.companion_id,
              fact: item.fact?.trim().slice(0, 300) ?? "",
              category: item.category && CATEGORIES.includes(item.category) ? item.category : "basic",
            }));
          if (additions.length) await supabase.from("companion_memories").insert(additions);
          for (const item of parsed.update ?? []) {
            if (!item.id || !item.fact || pinnedIds.has(item.id)) continue;
            await supabase
              .from("companion_memories")
              .update({ fact: item.fact.trim().slice(0, 300), updated_at: new Date().toISOString() })
              .eq("id", item.id)
              .eq("user_id", userId);
          }
          const removals = (parsed.delete ?? []).filter((id) => typeof id === "string" && !pinnedIds.has(id));
          if (removals.length) await supabase.from("companion_memories").delete().in("id", removals).eq("user_id", userId);
        }
      } catch (error) { console.error("memory extraction failed", error); }
    }

    if (userMessages > 0 && userMessages % SUMMARY_EVERY === 0) {
      try {
        const transcript = turns.map((turn) => `${turn.role === "user" ? "Người dùng" : "Nhân vật"}: ${turn.content}`).join("\n");
        const summary = (await askModel(apiKey, SUMMARY_PROMPT, [
          { role: "user", content: `Tóm tắt cũ:\n${companion.memory_summary || "(chưa có)"}\n\nTin nhắn gần đây:\n${transcript}` },
        ], FAST_MODEL)).trim().slice(0, 1500);
        if (summary) await supabase.from("companions").update({ memory_summary: summary }).eq("id", data.companion_id);
      } catch (error) { console.error("summary refresh failed", error); }
    }
    return { reply, messages: bubbles };
  });
