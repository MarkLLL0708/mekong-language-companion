// Pure chat-page data: roleplay scenarios and reminder parsing (no I/O).

export type Scenario = {
  id: string; emoji: string; name: readonly [string, string];
  prompt: string; suggestions: readonly (readonly [string, string])[];
};

export const SCENARIOS: readonly Scenario[] = [
  { id: "free", emoji: "💬", name: ["Trò chuyện tự do", "Free chat"], prompt: "", suggestions: [] },
  { id: "late_night", emoji: "🌙", name: ["Tâm sự đêm muộn", "Late night talk"],
    prompt: "Bối cảnh: đêm khuya, cả hai nằm nhắn tin trước khi ngủ. Giọng nhỏ, chậm, thủ thỉ, dễ mở lòng, nói về suy nghĩ và ước mơ.",
    suggestions: [["Còn thức hả?", "Still awake?"], ["Hôm nay điều gì mệt nhất?", "What was the hardest part of today?"], ["Ở lại với mình thêm chút nữa", "Stay with me a bit longer"]] },
  { id: "cafe_date", emoji: "☕", name: ["Hẹn hò quán quen", "Cozy cafe date"],
    prompt: "Bối cảnh: hai người đang ngồi đối diện ở quán cà phê quen, nhâm nhi cà phê sữa đá, ngắm phố. Thoải mái, nhẹ nhàng, hay nhận xét chuyện xung quanh.",
    suggestions: [["Uống gì nè?", "What are you drinking?"], ["Chỗ nào trong thành phố bạn thích nhất?", "Your favorite spot in town?"], ["Nhìn bạn hôm nay xinh ghê", "You look great today"]] },
  { id: "flirty", emoji: "🔥", name: ["Trêu ghẹo ngọt ngào", "Flirty banter"],
    prompt: "Bối cảnh: trêu ghẹo qua lại, đối đáp lém lỉnh, khen bất ngờ, có chút căng thẳng ngọt ngào. Vẫn đúng giai đoạn mối quan hệ.",
    suggestions: [["Hôm nay trông dễ thương hơn nữa đó", "You look even cuter today"], ["Lúc nào cũng thả thính vậy hả?", "Are you always this flirty?"], ["Cá là nhớ mình rồi", "Bet you missed me"]] },
  { id: "comfort", emoji: "🤍", name: ["An ủi & vỗ về", "Caring & comfort"],
    prompt: "Bối cảnh: người ấy vừa trải qua ngày mệt. Lắng nghe, đồng cảm, vỗ về, không giảng đạo, cho cảm giác an toàn.",
    suggestions: [["Hôm nay mệt quá", "Today was really tiring"], ["Cho mình xả chút nha", "Let me vent for a minute"], ["Nói gì đó dễ thương đi", "Say something nice to me"]] },
  { id: "first_date", emoji: "🌸", name: ["Buổi hẹn đầu", "First date butterflies"],
    prompt: "Bối cảnh: như buổi hẹn đầu tiên, hơi ngại, tò mò, hỏi han để hiểu nhau, có chút lúng túng dễ thương.",
    suggestions: [["Lúc nãy mình hơi hồi hộp khi nhắn", "I was a bit nervous to text you"], ["Kể một bí mật về bạn đi", "Tell me one secret about yourself"], ["Bạn thích kiểu hẹn hò nào?", "What's your ideal date?"]] },
];

export function scenarioById(id: string | null | undefined): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0]!;
}

export const QUICK_REMINDERS: readonly { emoji: string; text: readonly [string, string]; minutes: number }[] = [
  { emoji: "💧", text: ["Uống nước", "Drink water"], minutes: 60 },
  { emoji: "🛌", text: ["Ngủ sớm", "Sleep early"], minutes: 180 },
  { emoji: "🥗", text: ["Ăn đúng giờ", "Eat on time"], minutes: 120 },
  { emoji: "🧘", text: ["Nghỉ ngơi 5 phút", "Take a 5-min break"], minutes: 30 },
];

/**
 * Detects "nhắc ... / remind me ..." requests and works out when they are due.
 * Defaults to one hour later; understands "N phút/giờ", "in N minutes/hours", "tối nay/tonight" (21:00), "mai/tomorrow" (09:00).
 */
export function parseReminder(text: string, now: Date = new Date()): { title: string; dueAt: Date } | null {
  const raw = text.trim();
  const m = raw.match(/(?:nhắc(?:\s+(?:anh|em|mình|tôi|tui|tớ|chị))?(?:\s+nhớ)?|remind\s+me(?:\s+to)?)\s+(.+)/i);
  if (!m) return null;
  let body = m[1]!.trim();
  const due = new Date(now.getTime() + 60 * 60000);
  const rel = body.match(/(?:sau\s+|in\s+)?(\d+)\s*(phút|phut|minutes?|mins?|tiếng|giờ|gio|hours?|h)\b(?:\s+nữa)?/i);
  if (rel) {
    const n = Number(rel[1]);
    const minutes = /phút|phut|min/i.test(rel[2]!) ? n : n * 60;
    due.setTime(now.getTime() + minutes * 60000);
    body = body.replace(rel[0], " ");
  } else if (/ngày mai|sáng mai|mai|tomorrow/i.test(body)) {
    due.setTime(now.getTime()); due.setDate(due.getDate() + 1); due.setHours(9, 0, 0, 0);
    body = body.replace(/ngày mai|sáng mai|mai|tomorrow( morning)?/i, " ");
  } else if (/tối nay|tonight/i.test(body)) {
    due.setTime(now.getTime()); due.setHours(21, 0, 0, 0);
    if (due <= now) due.setTime(now.getTime() + 60 * 60000);
    body = body.replace(/tối nay|tonight/i, " ");
  }
  const title = body.replace(/\b(nha|nhé|nhe|nghen|please|pls)\b/gi, " ").replace(/[.!?]+$/g, "").replace(/\s+/g, " ").trim();
  if (!title) return null;
  return { title: title.slice(0, 200), dueAt: due };
}
