// Pressure timer, suspicion meters, wildcard events and ranked outcomes for the Drama Room.
export const PANIC_SECONDS = 30;
export const FAST_REPLY_SECONDS = 10;

/** Should a panic countdown start after this AI batch? */
export function needsPanic(lines: { lying?: boolean; evidence?: unknown }[], heat: number) {
  return lines.some((l) => l.lying || !!l.evidence) || heat >= 55;
}

/** Suspicion update for one speaker after a line (0–100). */
export function suspicionAfter(cur: number, line: { lying?: boolean; bpm?: number; evidence?: unknown }) {
  let d = line.lying ? 18 : (line.bpm ?? 0) >= 115 ? 8 : -3;
  if (line.evidence) d -= 6; // the one dropping receipts looks more credible
  return clamp(cur + d);
}
/** Your own suspicion: hesitation hurts, fast replies help. */
export function userSuspicionAfter(cur: number, seconds: number | null) {
  if (seconds === null) return clamp(cur + 25); // timed out
  return clamp(cur + (seconds <= FAST_REPLY_SECONDS ? -10 : seconds <= 20 ? 0 : 8));
}
export const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export type Wildcard = { id: string; emoji: string; vi: string; en: string; prompt: string; heat: number };
export const WILDCARDS: Wildcard[] = [
  { id: "leak", emoji: "📸", vi: "Ai đó vừa leak story Instagram tối qua…", en: "Someone just leaked last night's Instagram story…", prompt: "Một người ngoài vừa leak story Instagram tối qua, làm lộ ai thật sự ở đâu. Cả nhóm phải phản ứng ngay.", heat: 15 },
  { id: "pocket", emoji: "📞", vi: "Cuộc gọi nhầm túi! Nghe thấy tiếng cười lạ…", en: "Pocket call! Someone else is laughing in the background…", prompt: "Một nhân vật lỡ bấm gọi nhầm trong túi, nghe được tiếng nhạc quán cà phê và tiếng cười của người khác. Bằng chứng giọng nói (voice).", heat: 18 },
  { id: "location", emoji: "📍", vi: "Định vị vừa được chia sẻ… sai chỗ rồi!", en: "A live location just got shared… wrong place!", prompt: "Định vị trực tiếp của một nhân vật vừa bị chia sẻ nhầm, cho thấy họ ở chỗ khác với lời khai.", heat: 14 },
  { id: "ragequit", emoji: "🚪", vi: "Có người vừa rời nhóm trong cơn giận!", en: "Someone just rage-quit the group!", prompt: "Nhân vật bị dồn ép nhất giận dỗi rời nhóm, rồi quay lại ngay hoặc nhắn tiếp đầy cay cú.", heat: 12 },
  { id: "deleted", emoji: "🗑️", vi: "Ai đó vừa thu hồi tin nhắn… nhưng mọi người đã thấy", en: "Someone unsent a message… but everyone saw it", prompt: "Một nhân vật vừa thu hồi một tin nhắn tự tố cáo mình, nhưng người khác đã kịp đọc và trích lại.", heat: 16 },
];
export function rollWildcard(round: number, used: string[], rand: () => number = Math.random): Wildcard | null {
  if (round < 2) return null;
  const left = WILDCARDS.filter((w) => !used.includes(w.id));
  if (!left.length || rand() > 0.35) return null;
  return left[Math.floor(rand() * left.length)] ?? null;
}

export type Outcome = { emoji: string; vi: string; en: string };
export function rankOutcome(seat: "them" | "me" | "watch", userSusp: number, maxRival: number, heat: number): Outcome {
  if (heat >= 95) return { emoji: "💥", vi: "Vỡ trận toàn tập", en: "Total Meltdown" };
  if (seat === "me") {
    if (userSusp <= 25) return { emoji: "🏆", vi: "Cao thủ thoát hiểm", en: "The Smooth Operator" };
    if (userSusp >= 75) return { emoji: "🤝", vi: "Liên minh người yêu cũ", en: "The Ex-Alliance" };
    return { emoji: "😮‍💨", vi: "Thoát trong gang tấc", en: "Barely Survived" };
  }
  if (maxRival >= 70) return { emoji: "👑", vi: "Thám tử vạch mặt", en: "The Exposer" };
  return { emoji: "🫣", vi: "Vẫn còn nghi ngờ", en: "Still Suspicious" };
}
