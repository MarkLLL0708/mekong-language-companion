import { SCENARIOS, SCENARIO_PROOF, SEAT_ENDINGS, type HotSeat, type RichLine, type ScenarioProof } from "./drama";

export function hasAdmission(message: string) {
  return /\bI (?:lied|was lying|admit|confess)\b|\bI'll confess\b|\bI should have told you\b|mình (?:đã nói dối|thú nhận)|tôi (?:đã nói dối|thú nhận)/i.test(message);
}

/** Fixed relationship facts shared by the setup, narrator and AI. */
export function storyFacts(seat: HotSeat, scenarioId: string, cast: string[], lang: "en" | "vi") {
  const first = cast[0];
  const second = cast[1];
  if (!first || !second) return "";
  if (seat === "watch") {
    const events: Record<string, [string, string]> = {
      "stolen-crush": [`${first} và ${second} phát hiện cùng hẹn hò một người. ${first} tố ${second} cướp crush, nhưng chưa rõ ai biết trước.`, `${first} and ${second} discovered they date the same person. ${first} accuses ${second} of stealing their crush, but who knew first is unconfirmed.`],
      "leaked-screenshot": [`Tin nhắn nói xấu riêng tư của ${first} và ${second} bị leak. Họ đổ lỗi cho nhau; chưa xác định người leak. Bạn đã thấy cả hai đoạn chat, nhưng không mặc nhiên là thủ phạm.`, `${first} and ${second}'s private trash talk was leaked. They blame each other; the leaker is unconfirmed. You saw both chats, but that does not make you the leaker.`],
      "wedding-plus-one": [`${second} dẫn người yêu cũ của ${first} đến đám cưới bạn chung. ${first} bị tổn thương; ${second} phải giải thích lựa chọn đó.`, `${second} brought ${first}'s ex to a mutual friend's wedding. ${first} is hurt; ${second} must explain that choice.`],
      "money-owed": [`${second} nợ ${first} phần tiền phòng chuyến Đà Lạt đã ba tháng, nhưng vừa đăng story túi hiệu mới. Chưa rõ túi mua hay được tặng; không bịa số tiền hoặc thanh toán.`, `${second} owes ${first} their Da Lat room share after three months, but posted a new designer bag. Whether the bag was bought or gifted is unknown; do not invent amounts or payments.`],
      "secret-group": [`${second} tạo nhóm chat không có ${first}. ${first} phát hiện và hỏi tại sao bị loại.`, `${second} created a chat group excluding ${first}. ${first} discovered it and wants to know why.`],
      "birthday-snub": [`${second} tổ chức sinh nhật, mời và tag cả nhóm trừ ${first}. ${first} hỏi tại sao bị bỏ ngoài.`, `${second} hosted the birthday party, invited and tagged the group except ${first}. ${first} asks why they were left out.`],
    };
    const event = events[scenarioId]?.[lang === "en" ? 1 : 0];
    if (!event) return "";
    return `${event} ${lang === "en" ? "You are their mutual friend, not the accused." : "Bạn là bạn chung, không phải người bị tố."}`;
  }
  const en: Record<string, string> = {
    "double-dinner": `You told ${first} it was a client dinner, but took ${second} on a candlelit date. ${second}'s story exposed you to ${first}.`,
    asleep: `You told ${first} you were going to sleep, then went to the bar with ${second}. ${first} saw the late-night story of you together. ${second} was there with you, not ${first}.`,
    "wrong-name": `You sent ${first} a romantic voice note but called them ${second}.`,
    "same-flowers": `You sent ${first} and ${second} identical flowers with the same "only you" card. They compared the deliveries.`,
    "second-phone": `${first} found your hidden phone. The romantic message was from ${second}, saved under a fake contact name.`,
    "business-trip": `You told ${first} it was a work trip. ${first} found ${second} at the airport with a ticket for your flight. A shared booking or payment is not established.`,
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
    "business-trip": `Bạn nói với ${first} là đi công tác. ${first} gặp ${second} ở sân bay với vé cùng chuyến của bạn. Chưa có bằng chứng chung mã đặt chỗ hay thanh toán.`,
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
    : "FIXED TARGET: The selected avatars dispute this scenario with each other. The USER is a mutual friend who may comment, not a secretly guilty lover. Preserve the named initiator and affected friend in the canonical scene. Unconfirmed motives or the screenshot leaker stay unconfirmed unless established in the conversation. Do not change that role.";
}

/** Every surface reuses this evidence; AI tags can never create a second scandal. */
export function storyProof(seat: HotSeat, scenarioId: string, cast: string[]): ScenarioProof | undefined {
  if (!SCENARIOS[seat].some((s) => s.id === scenarioId)) return undefined;
  const proof = SCENARIO_PROOF[scenarioId];
  const first = cast[0]; const second = cast[1];
  if (!proof || !first || !second) return undefined;
  const fill = (text: string) => text.replaceAll("{first}", first).replaceAll("{second}", second);
  return { ...proof, caption: [fill(proof.caption[0]), fill(proof.caption[1])], owner: ["asleep", "burner", "birthday-snub"].includes(scenarioId) ? second : first };
}

export function proofRequested(move: string, chaos: string) {
  return /(?:show|send|give|bring|recheck).{0,25}(?:proof|receipt|evidence)|(?:bằng chứng|hóa đơn)|re-examine the pinned proof/i.test(`${move} ${chaos}`);
}

export function constrainStoryEvidence(lines: RichLine[], proof: ScenarioProof, lang: "en" | "vi", reveal: boolean): RichLine[] {
  let attached = false;
  return lines.map((line, i) => {
    const { evidence: _discarded, ...original } = line;
    const locations = [proof.venue, proof.venue?.split("·")[0]?.trim()].filter((s): s is string => Boolean(s));
    let text = original.text;
    for (const location of locations) text = text.split(location).join("");
    text = text.replace(/\b\d{1,2}[:h]\d{2}(?:\s*(?:AM|PM))?\b/gi, "").replace(/\b\d[\d.,]*\s*(?:VND|đ|₫)\b/gi, "").replace(/\s{2,}/g, " ").trim();
    const dialogue = { ...original, text: text || (lang === "en" ? "Look at the pinned proof. 👇" : "Nhìn bằng chứng đã ghim đi. 👇") };
    if (reveal && !attached && (line.evidence || i === 0)) {
      attached = true;
      return { ...dialogue, evidence: { kind: proof.kind, caption: proof.caption[lang === "en" ? 1 : 0] } };
    }
    return dialogue;
  });
}

export function storyEndingRule(seat: HotSeat, ending: string, cast: string[]) {
  const choice = SEAT_ENDINGS[seat].find((e) => e.id === ending || e.en === ending || e.vi === ending);
  if (!choice) return "";
  const rules: Record<string, string> = {
    pickone: `The user wants to choose one of ${cast.join(" / ")}. Only use a name explicitly chosen in the latest user message or history; otherwise ask which one. Never select for them. Neither lover is obliged to forgive.`,
    beg: "The user asks both lovers for forgiveness. Respond to that request without inventing forgiveness, a breakup, or another date as settled facts.",
    ghost: "The user chose to block the group and leave. Give the selected cast's final reactions; no new incoming evidence, chase, or reopening the scene.",
    sideA: "The user sides with whoever was wronged. Use only established facts; when guilt is unconfirmed, do not invent a culprit or claim the user named a side.",
    makeup: "The user asks the friends to reconcile. They may accept or hesitate, but do not erase the incident or invent repayment, gifts, or proof.",
    leave: "The mutual friend leaves the group. The selected avatars react to that departure, not to a romantic breakup with the user.",
  };
  return `ENDING CONTINUITY: ${rules[choice.id] ?? ""} Resolve THIS conflict using existing facts, without new evidence, new participants or a new scandal.`;
}