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
  { id: "leak", emoji: "📸", vi: "Cả hai đang nhìn lại bằng chứng đã ghim.", en: "Both look back at the pinned proof.", prompt: "Re-examine the existing pinned proof in this scenario. A selected avatar notices a contradiction already visible there. No new proof or outside person.", heat: 15 },
  { id: "pocket", emoji: "🤐", vi: "Một câu hỏi bị bỏ qua lại được nhắc tới.", en: "The unanswered question comes back.", prompt: "A selected avatar returns to a question the user has not answered. If the user already confessed, ask about repairing trust instead. No new recording or event.", heat: 18 },
  { id: "location", emoji: "👀", vi: "Lời giải thích vừa rồi bị soi kỹ hơn.", en: "The last explanation gets a closer look.", prompt: "Question one specific inconsistency in the latest explanation using only the established scene. Respect any admitted facts. No new location or affair.", heat: 14 },
  { id: "ragequit", emoji: "💬", vi: "Câu trả lời tiếp theo có thể thay đổi tất cả.", en: "The next answer could change everything.", prompt: "A selected avatar pauses the insults and asks what happens to the relationship now. Nobody leaves or joins. No new scandal.", heat: 12 },
  { id: "deleted", emoji: "😶", vi: "Không ai muốn là người tin thêm lần nữa.", en: "Neither wants to be the one fooled again.", prompt: "A selected avatar voices a fear grounded in this scenario and the latest reply. Do not invent an unsent message or new incident.", heat: 16 },
];
export function rollWildcard(round: number, used: string[], rand: () => number = Math.random): Wildcard | null {
  if (round < 2) return null;
  const left = WILDCARDS.filter((w) => !used.includes(w.id));
  if (!left.length || rand() > 0.35) return null;
  return left[Math.floor(rand() * left.length)] ?? null;
}

export type Outcome = { emoji: string; vi: string; en: string };
export function rankOutcome(seat: "me" | "watch", userSusp: number, maxRival: number, heat: number): Outcome {
  if (heat >= 95) return { emoji: "💥", vi: "Vỡ trận toàn tập", en: "Total Meltdown" };
  if (seat === "me") {
    if (userSusp <= 25) return { emoji: "🏆", vi: "Cao thủ thoát hiểm", en: "The Smooth Operator" };
    if (userSusp >= 75) return { emoji: "🤝", vi: "Liên minh người yêu cũ", en: "The Ex-Alliance" };
    return { emoji: "😮‍💨", vi: "Thoát trong gang tấc", en: "Barely Survived" };
  }
  if (maxRival >= 70) return { emoji: "👑", vi: "Thám tử vạch mặt", en: "The Exposer" };
  return { emoji: "🫣", vi: "Vẫn còn nghi ngờ", en: "Still Suspicious" };
}
