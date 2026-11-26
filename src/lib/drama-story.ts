import type { HotSeat } from "./drama";

export function hasAdmission(message: string) {
  return /\bI (?:lied|was lying|admit|confess)\b|\bI'll confess\b|\bI should have told you\b|mình (?:đã nói dối|thú nhận)|tôi (?:đã nói dối|thú nhận)/i.test(message);
}

/** Fixed relationship facts shared by the setup, narrator and AI. */
export function storyFacts(seat: HotSeat, scenarioId: string, cast: string[], lang: "en" | "vi") {
  const first = cast[0];
  const second = cast[1];
  if (!first || !second) return "";
  if (seat === "watch") return lang === "en"
    ? `${first} and ${second} are the two people in this dispute. You are their mutual friend, not the accused.`
    : `${first} và ${second} đang tranh cãi. Bạn là bạn chung, không phải người bị tố.`;
  const en: Record<string, string> = {
    "double-dinner": `You told ${first} it was a client dinner, but took ${second} on a candlelit date. ${second}'s story exposed you to ${first}.`,
    asleep: `You told ${first} you were going to sleep, then went to the bar with ${second}. ${first} saw the late-night story of you together. ${second} was there with you, not ${first}.`,
    "wrong-name": `You sent ${first} a romantic voice note but called them ${second}.`,
    "same-flowers": `You sent ${first} and ${second} identical flowers with the same "only you" card. They compared the deliveries.`,
    "second-phone": `${first} found your hidden phone. The romantic message was from ${second}, saved under a fake contact name.`,
    "business-trip": `You told ${first} it was a work trip. ${first} found ${second} at the airport with a ticket for your flight.`,
    "camera-roll": `You sent ${first} a screenshot that accidentally exposed a selfie of you with ${second}.`,
    "grab-receipt": `${first} saw your overnight Grab trip to ${second}'s apartment on your shared account. You must explain the visit.`,
    "same-cafe": `You booked ${first} and ${second} for separate dates at the same café. The dates overlapped and both found you at the table.`,
    burner: `${first} discovered your flirty burner-account comments on ${second}'s photos. You had claimed you barely use social media.`,
  };
  const vi: Record<string, string> = {
    "double-dinner": `Bạn nói với ${first} là đi tiếp khách, nhưng hẹn hò cùng ${second}. Story của ${second} làm ${first} phát hiện.`,
    asleep: `Bạn nói với ${first} là đi ngủ, nhưng đến quán bar cùng ${second}. ${first} thấy story hai người. ${second} đi cùng bạn, không phải ${first}.`,
    "wrong-name": `Bạn gửi ghi âm tình cảm cho ${first} nhưng gọi nhầm tên ${second}.`,
    "same-flowers": `Bạn gửi ${first} và ${second} hoa giống nhau với thiệp "chỉ có em". Họ đã so sánh hai đơn.`,
    "second-phone": `${first} tìm thấy điện thoại bí mật của bạn. Tin nhắn tình cảm là từ ${second}, được lưu bằng tên giả.`,
    "business-trip": `Bạn nói với ${first} là đi công tác. ${first} gặp ${second} ở sân bay với vé cùng chuyến của bạn.`,
    "camera-roll": `Bạn gửi ${first} ảnh chụp màn hình nhưng vô tình để lộ selfie cùng ${second}.`,
    "grab-receipt": `${first} thấy chuyến Grab qua đêm của bạn đến căn hộ ${second}. Bạn phải giải thích chuyến đi.`,
    "same-cafe": `Bạn hẹn ${first} và ${second} vào hai giờ khác nhau ở cùng quán. Lịch trùng nhau và cả hai gặp bạn tại bàn.`,
    burner: `${first} phát hiện bình luận thả thính từ tài khoản phụ của bạn dưới ảnh ${second}. Bạn từng nói ít dùng mạng.`,
  };
  return (lang === "en" ? en : vi)[scenarioId] ?? "";
}

export function storyTargetRule(seat: HotSeat) {
  return seat === "me"
    ? "FIXED TARGET: The USER is responsible for the lie/date/visit. Both selected avatars date the USER. Address alibi questions directly to the USER, never to the other avatar. The second avatar knows what happened during their time with the user; do not make them ask who accompanied the user when they were that companion. Jealous remarks between avatars must not transfer responsibility for the user's actions. Do not invent a new affair, change these roles, or turn a selected avatar into the accused. Any twist must reinterpret the existing scenario, not introduce a different scandal."
    : "FIXED TARGET: The selected avatars dispute this scenario with each other. The USER is a mutual friend who may comment, not a secretly guilty lover. Do not change that role.";
}