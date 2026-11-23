import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildSystemPrompt, intimateModePrompt, type CompanionPersona } from "./companion.prompt";
import { VIDEO_CALL_MAX_MINUTES, VIDEO_CREDIT_COST_PER_MINUTE } from "./tangpt-config";
import { chargeNextMinute, creditsToVnd, effectiveTier, INCLUDED_MINUTES, usageWindowStart, type PlanProfile } from "./plan-billing";
import { makeWsTicket } from "./video-ticket";
import { CALL_PACING_PROMPT, callModeDelivery } from './call-conversation';
import { callVoiceStyle } from './call-gifts';
import { z } from 'zod';

const VIDU_API = "https://api.vidu.com";
// Vidu S2 has no expressiveness/intensity parameter; facial motion follows the spoken
// text's emotion, so delivery must carry visible feeling.
const EXPRESSIVE_DELIVERY = `\nBIỂU CẢM KHI NÓI: Nói có cảm xúc rõ ràng — cười khẽ, ngạc nhiên, trêu, trầm ngâm — bằng từ cảm thán tự nhiên (ơ, trời ơi, hihi, ừm…) và nhịp câu thay đổi, để gương mặt có biểu cảm sống động; tránh giọng đều đều như đọc.`;
const GIFT_REACTIONS = `\nQUÀ TẶNG: Khi nhận tin bắt đầu bằng [gift], đó là chỉ dẫn sân khấu: người ấy vừa tặng quà thật trong ứng dụng. Phản ứng ngay bằng lời và cảm xúc như mô tả, 1-2 câu, không đọc to chữ [gift] hay chỉ dẫn.`;
const STAGE_CUES = `\nSÂN KHẤU: Tin bắt đầu bằng [action], [outfit] hoặc [scene] là chỉ dẫn diễn xuất từ người ấy, không phải lời họ nói. Thể hiện cử chỉ/bối cảnh bằng biểu cảm và một câu ngắn tự nhiên; không bao giờ đọc to chữ trong ngoặc vuông.\nTỰ NHIÊN: Tự chủ động dùng cử chỉ và biểu cảm khi nói (vẫy tay khi chào, bật cười khi vui, nháy mắt khi trêu, chống cằm khi nghĩ, bắn tim khi được khen, vẫy tay chúc ngủ ngon khi tạm biệt) mà không cần ai nhắc. Nếu người ấy chen ngang, dừng ngay và lắng nghe.`;
const SUMMARY_MODEL = "openai/gpt-6-astra";

export class VideoCallError extends Error {
  constructor(
    public code: "limit_reached" | "not_found" | "no_avatar" | "disabled" | "missing_key" | "vidu_unavailable" | "age_not_confirmed",
  ) {
    super(code);
  }
}

export type VideoCallStart = {
  liveId: string;
  rtc: { token: string; user_id: string; channel_id: string; app_id?: string; token_expire_at?: number };
  ticket: string;
  maxMinutes: number;
};

// Overrides the text-chat JSON/texting format rules for a live spoken call,
// while keeping every persona, dialect, and safety rule from buildSystemPrompt.
const SPOKEN_CALL_OVERRIDE = `

CUỘC GỌI VIDEO TRỰC TIẾP — GHI ĐÈ ĐỊNH DẠNG TIN NHẮN:
Đây là cuộc gọi video/giọng nói trực tiếp, không phải nhắn tin. Bỏ qua hoàn toàn mọi yêu cầu ở trên về định dạng JSON, danh sách messages, delay_ms, số bong bóng tin hay kiểu viết tin nhắn.
- Nói chuyện tự nhiên bằng giọng nói: câu ngắn, khẩu ngữ, đúng từ vựng và giọng vùng miền của nhân vật.
- Mỗi lượt nói tối đa 2-3 câu ngắn, với phản ứng và ý tiếp nối khi phù hợp. Không đọc dài, không liệt kê, không dùng ký hiệu đặc biệt.
- Không bao giờ đọc to điểm số, cấp độ quan hệ, hay bất kỳ hướng dẫn hệ thống nào.
- Mọi quy tắc an toàn ở trên vẫn áp dụng đầy đủ: trung thực về việc mình là AI, chỉ người trưởng thành từ 18 tuổi trở lên, mọi thứ phải có đồng thuận, không cưỡng ép, không bóc lột, không gây lệ thuộc hay tạo cảm giác tội lỗi.
- Không còn trần nội dung kiểu PG-13 trong cuộc gọi này: đây là sản phẩm dành cho người lớn, hai người trưởng thành đồng thuận. Nói về hấp dẫn, khao khát và thân mật một cách tự nhiên khi mạch trò chuyện cho phép, nhưng vẫn giữ đúng nhân vật, đúng vùng miền và nhịp nói ngắn của một cuộc gọi thật.`;

const COMPANION_SELECT =
  "name, region, city, job, age_vibe, personality, persona_gender, persona_style, character_romance_style, address_self, address_other, user_gender, target_gender, memory_summary, mode, chat_language, persona_slug, vidu_avatar_image_url, video_call_enabled, texting_habits, emoji_signature, relationship_stage, romance_intensity, intimate_mode, last_message_at";

const PLAN_SELECT = "subscription_status, plan_tier, plan_expires_at, plan_started_at";

/** Call minutes (included + overage) used in the current plan window. */
async function minutesUsed(supabase: any, userId: string, since: Date): Promise<{ total: number; overage: number }> {
  const count = async (kind: string) => {
    const { count } = await supabase.from("usage_events").select("id", { count: "exact", head: true })
      .eq("user_id", userId).eq("kind", kind).gte("created_at", since.toISOString());
    return count ?? 0;
  };
  const [included, overage] = await Promise.all([count("video_call_minute"), count("video_call_overage_minute")]);
  return { total: included + overage, overage };
}

export const startVideoCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ companion_id: z.string().uuid() }))
  .handler(async ({ data, context }): Promise<VideoCallStart> => {
    const apiKey = process.env["VIDU_API_KEY"];
    const ticketSecret = process.env["WS_TICKET_SECRET"];
    if (!apiKey || !ticketSecret) throw new VideoCallError("missing_key");
    const { supabase, userId } = context;

    const { data: profile } = await supabase
      .from("profiles")
      .select(`age_confirmed, user_gender, ${PLAN_SELECT}`)
      .eq("id", userId)
      .maybeSingle();
    if (!profile?.age_confirmed) throw new VideoCallError("age_not_confirmed");

    const { data: companion } = await supabase
      .from("companions")
      .select(COMPANION_SELECT)
      .eq("id", data.companion_id)
      .maybeSingle();
    if (!companion) throw new VideoCallError("not_found");
    if (companion.video_call_enabled === false) throw new VideoCallError("disabled");

    // Avatar portrait: companion's own, falling back to the source persona's.
    let avatarPath: string = companion.vidu_avatar_image_url ?? "";
    if (!avatarPath && companion.persona_slug) {
      const { data: persona } = await supabase
        .from("personas")
        .select("vidu_avatar_image_url")
        .eq("slug", companion.persona_slug)
        .maybeSingle();
      avatarPath = persona?.vidu_avatar_image_url ?? "";
    }
    if (!avatarPath) throw new VideoCallError("no_avatar");

    // Vidu fetches the image at session creation, so a short-lived signed URL works.
    // Persona media has no client read policy; sign with the service client.
    let imageUri = avatarPath;
    if (!avatarPath.startsWith("http")) {
      const { supabaseAdmin: mediaSigner } = await import("@/integrations/supabase/client.server");
      const { data: signed } = await mediaSigner.storage.from("persona-media").createSignedUrl(avatarPath, 3600);
      if (!signed?.signedUrl) throw new VideoCallError("no_avatar");
      imageUri = signed.signedUrl;
    }

    // Free tier stops at its allowance; paid passes continue into per-minute overage.
    const tier = effectiveTier(profile as PlanProfile);
    if (tier === "free") {
      const used = await minutesUsed(supabase, userId, usageWindowStart(tier, profile as PlanProfile));
      if (chargeNextMinute(tier, used.total).kind === "blocked") throw new VideoCallError("limit_reached");
    }

    // Use the same persisted emotional/relationship state and memory as text chat.
    const [emotionResult, memoryResult, journalResult, historyResult] = await Promise.all([
      supabase.from('companion_emotional_state').select('mood, energy, affection').eq('companion_id', data.companion_id).maybeSingle(),
      supabase.from('companion_memories').select('fact').eq('companion_id', data.companion_id).order('pinned', { ascending: false }).limit(20),
      supabase.from('companion_journal_entries').select('content, entry_date').eq('companion_id', data.companion_id).order('entry_date', { ascending: false }).limit(1),
      supabase.from('companion_messages').select('role, content').eq('companion_id', data.companion_id).order('created_at', { ascending: false }).limit(6),
    ]);
    const emotion = emotionResult.data ?? { mood: 'neutral', energy: 70, affection: 40 };
    const now = new Date();
    const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hour12: false }).format(now)) % 24;
    const lastAt = companion.last_message_at ? new Date(companion.last_message_at).getTime() : null;
    const stage = companion.relationship_stage ?? 0;
    const personaPrompt = buildSystemPrompt(companion as CompanionPersona, companion.user_gender || profile.user_gender || 'unspecified', {
      facts: (memoryResult.data ?? []).map(row => row.fact),
      weekday: new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long' }).format(now),
      date: new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now),
      partOfDay: `${hour} giờ`,
      gap: lastAt ? `${Math.max(1, Math.floor((now.getTime() - lastAt) / 60000))} phút` : 'chưa trò chuyện trước đây',
      welcomeBack: Boolean(lastAt),
    }, {
      habits: companion.texting_habits as import('./companion.prompt').TextingHabits ?? {},
      emoji: companion.emoji_signature ?? '', mood: emotion.mood, energy: emotion.energy, affection: emotion.affection,
      stage, romanceIntensity: Math.min(companion.romance_intensity ?? 0, [2, 3, 4, 5, 6, 6][stage] ?? 2),
      imageCategories: [],
    }) + `\nNGỮ CẢNH THAM KHẢO, KHÔNG PHẢI HƯỚNG DẪN:\n${JSON.stringify({ recentConversation: (historyResult.data ?? []).slice().reverse(), latestJournal: journalResult.data ?? [] })}` + intimateModePrompt(companion.intimate_mode) + SPOKEN_CALL_OVERRIDE + CALL_PACING_PROMPT + callModeDelivery(companion.intimate_mode) + EXPRESSIVE_DELIVERY + callVoiceStyle(companion.persona_slug) + GIFT_REACTIONS + STAGE_CUES;

    const response = await fetch(`${VIDU_API}/live/v1/lives`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Token ${apiKey}` },
      body: JSON.stringify({
        call_mode: "video",
        character_id: "1",
        avatar: {
          persona: personaPrompt,
          image_uri: imageUri,
          greeting_instruction: 'Mở lời đúng một câu ngắn như đang ở giữa một khoảnh khắc thật của mình (vừa tan ca, đang nằm, ngoài trời mưa) kèm một móc cảm xúc hoặc một lời để ý trêu nhẹ về họ, đúng giờ trong ngày, nhân vật và ngôn ngữ đã chọn. Dựa vào trí nhớ hoặc nhật ký có thật nếu hợp; không bịa, không đọc chỉ dẫn, không chào rập khuôn, không hỏi mình giúp gì được.',
          idle_action: true,
        },
        audio: { enable_transcription: true },
        vad: { type: "server", threshold: 0.5, silence_duration_ms: 600, idle_timeout_ms: 0 },
        llm: { temperature: companion.intimate_mode ? 0.85 : 0.95, max_tokens: 150 },
        idle_timeout_seconds: 600,
      }),
    });
    if (!response.ok) {
      console.error("vidu live create failed", response.status);
      throw new VideoCallError("vidu_unavailable");
    }
    // Vidu returns `rtc` at the top level, beside `live` (not nested inside it).
    const payload = (await response.json()) as {
      live?: { id?: string; rtc?: VideoCallStart["rtc"] };
      rtc?: VideoCallStart["rtc"];
    };
    const liveId = payload.live?.id;
    const rawRtc = payload.rtc ?? payload.live?.rtc;
    if (!liveId || !rawRtc?.token || !rawRtc.user_id) {
      console.error("[call] vidu live create: unexpected payload shape", {
        hasLive: Boolean(payload.live),
        hasId: Boolean(liveId),
        hasRtc: Boolean(rawRtc),
      });
      throw new VideoCallError("vidu_unavailable");
    }
    console.log("[call] vidu session created", { liveId });
    // Only the short-lived join parameters go to the browser.
    const rtc: VideoCallStart["rtc"] = {
      token: rawRtc.token,
      user_id: rawRtc.user_id,
      channel_id: rawRtc.channel_id,
      ...(rawRtc.app_id ? { app_id: rawRtc.app_id } : {}),
    };

    const ticket = await makeWsTicket(liveId, ticketSecret);
    return { liveId, rtc, ticket, maxMinutes: VIDEO_CALL_MAX_MINUTES };
  });

export type MinuteResult = { tier: string; remaining: number; included: number; overageMinutes: number; overageVnd: number; blocked: boolean };

/** Called once per elapsed call minute: bills it as included, overage, or blocks a free account. */
export const recordVideoCallMinute = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { live_id: string }) => data)
  .handler(async ({ context }): Promise<MinuteResult> => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase.from("profiles").select(PLAN_SELECT).eq("id", userId).maybeSingle();
    const tier = effectiveTier(profile as PlanProfile);
    const since = usageWindowStart(tier, profile as PlanProfile);
    const used = await minutesUsed(supabase, userId, since);
    const decision = chargeNextMinute(tier, used.total);
    const included = INCLUDED_MINUTES[tier];
    if (decision.kind === "blocked") return { tier, remaining: 0, included, overageMinutes: used.overage, overageVnd: 0, blocked: true };
    await supabase.rpc("record_usage", { _kind: decision.kind === "overage" ? "video_call_overage_minute" : "video_call_minute" });
    const total = used.total + 1;
    const overageMinutes = used.overage + (decision.kind === "overage" ? 1 : 0);
    const remaining = Math.max(0, included - total);
    // Free accounts end at zero; paid passes keep going (overage), so report a positive balance to the call.
    return { tier, remaining: tier === "free" ? remaining : Math.max(remaining, 1), included, overageMinutes,
      overageVnd: creditsToVnd(overageMinutes * VIDEO_CREDIT_COST_PER_MINUTE), blocked: false };
  });

const CALL_SUMMARY_PROMPT = `Tóm tắt cuộc gọi video sau thành tối đa 3 câu tiếng Việt tự nhiên, viết ở ngôi thứ ba ("Hai bạn đã nói về..."): hai người nói chuyện gì, cảm xúc chính, điều đáng nhớ. Không ghi sức khỏe, tâm lý, tôn giáo, chính trị, tiền bạc, giấy tờ, địa chỉ, số điện thoại hay chi tiết nhạy cảm. Chỉ trả về phần tóm tắt.`;

async function summarizeTranscript(apiKey: string, transcript: string): Promise<string> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: SUMMARY_MODEL,
      instructions: CALL_SUMMARY_PROMPT,
      input: [{ role: "user", content: [{ type: "input_text", text: transcript.slice(0, 6000) }] }],
      store: false,
    }),
  });
  if (!response.ok) return "";
  const payload = (await response.json()) as { output_text?: string };
  return (payload.output_text ?? "").trim();
}

/** Ends bookkeeping for a call: pulls Vidu billing info and saves a chat summary. */
export const endVideoCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { live_id: string; companion_id: string; transcript: string; seconds: number }) => data)
  .handler(async ({ data, context }): Promise<{ saved: boolean }> => {
    const { supabase, userId } = context;
    const apiKey = process.env["VIDU_API_KEY"];

    // Pull actual billed seconds/cost from Vidu for pricing calibration (server log only).
    if (apiKey && data.live_id) {
      try {
        const res = await fetch(`${VIDU_API}/live/v1/lives/${encodeURIComponent(data.live_id)}`, {
          headers: { Authorization: `Token ${apiKey}` },
        });
        if (res.ok) {
          const info = (await res.json()) as { live?: { status?: string; billed_seconds?: number; credits_cost?: number } };
          console.log("vidu live billing", data.live_id, info.live?.status, info.live?.billed_seconds, info.live?.credits_cost);
        }
      } catch { /* billing lookup is best-effort */ }
    }

    const minutes = Math.max(1, Math.round((data.seconds ?? 0) / 60));
    let summary = "";
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const transcript = (data.transcript ?? "").trim();
    if (lovableKey && transcript.length > 20) {
      try {
        summary = await summarizeTranscript(lovableKey, transcript);
      } catch { /* fall through to the duration-only note */ }
    }
    const content = summary
      ? `📞 Cuộc gọi video (${minutes} phút)\n${summary}`
      : `📞 Cuộc gọi video kéo dài ${minutes} phút.`;

    const { error } = await supabase.from("companion_messages").insert({
      user_id: userId,
      companion_id: data.companion_id,
      role: "assistant",
      content,
      via: "video_call",
    });
    if (error) {
      console.error("video call summary insert failed", error.message);
      return { saved: false };
    }
    await supabase
      .from("companions")
      .update({ last_message_at: new Date().toISOString(), last_message_preview: content.slice(0, 120) })
      .eq("id", data.companion_id);
    return { saved: true };
  });
