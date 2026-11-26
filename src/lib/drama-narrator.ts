import { hasAdmission, storyFacts } from "./drama-story";
/** Story beats are grounded in the selected conflict and the messages just shown. */
export type NarrSeat = "me" | "watch";
export type NarrLang = "vi" | "en";
export type NarrLine = { speaker: string; text?: string; lying?: boolean; evidence?: { kind: string } | undefined };
export type Narration = { title: string; text: string; nudge: string };
type Pair = readonly [string, string];

// The unresolved contradiction, not a recap of the entire scenario.
const STAKES: Record<string, Pair> = {
  "double-dinner": ["Bữa tối công việc bạn kể không khớp với bàn hẹn hò dưới ánh nến.", "Your client-dinner story doesn't fit a candlelit date."],
  asleep: ["Lời chúc ngủ ngon của bạn không khớp với story đi chơi khuya.", "Your goodnight message doesn't fit the late-night story."],
  "wrong-name": ["Cái tên bạn gọi trong ghi âm vẫn chưa được giải thích.", "The other name in your voice note still needs explaining."],
  "same-flowers": ["Tấm thiệp ‘duy nhất’ được gửi cho cả hai người.", "The ‘only you’ card went to both lovers."],
  "second-phone": ["Tên liên hệ giả không che được lời nhắn nhớ môi bạn.", "The fake contact name doesn't hide the message about missing your lips."],
  "business-trip": ["Chuyến công tác bạn kể không giải thích được người yêu đi cùng chuyến bay.", "Your work-trip story doesn't explain a lover on the same flight."],
  "camera-roll": ["Bức selfie lộ trong cuộn ảnh khiến lời giải thích của bạn bị nghi ngờ.", "The exposed selfie in your camera roll puts your explanation in doubt."],
  "grab-receipt": ["Chuyến xe đến căn hộ lạ vẫn chưa có lời giải thích từ bạn.", "Your ride to an unfamiliar apartment still needs an explanation."],
  "same-cafe": ["Hai người đã đến cùng một bàn; lịch hẹn của bạn không còn giấu được.", "Both dates reached the same table; your double booking is no longer hidden."],
  burner: ["Lời ‘ít dùng mạng’ không khớp với những bình luận thả thính của bạn.", "Your ‘barely online’ claim doesn't fit the flirty comments."],
  "stolen-crush": ["Cả hai đang yêu cùng một người; tình bạn có thể mất vì chuyện này.", "Both are dating the same person; their friendship is now on the line."],
  "leaked-screenshot": ["Đoạn nói xấu đã bị lộ; người gửi nó ra ngoài vẫn chưa chịu nhận.", "The private insults are exposed; whoever leaked them still hasn't owned up."],
  "wedding-plus-one": ["Dẫn người yêu cũ đến đám cưới khiến lời ‘không cố ý’ khó tin.", "Bringing an ex to the wedding makes ‘I didn't mean to hurt you’ hard to believe."],
  "money-owed": ["Tiền chuyến đi chưa trả, nhưng túi hiệu mới đã lên story.", "The trip debt is unpaid, but a new designer bag is already on the story."],
  "secret-group": ["Nhóm bí mật vẫn tồn tại; người bị bỏ ngoài muốn biết tại sao.", "The secret group exists; the excluded friend wants to know why."],
  "birthday-snub": ["Cả nhóm được mời, chỉ một người bị bỏ lại; lời ‘quên’ chưa đủ.", "Everyone was invited except one friend; ‘I forgot’ isn't enough."],
};

const proofNames: Record<string, Pair> = {
  grab: ["hóa đơn Grab", "Grab receipt"], bill: ["hóa đơn", "receipt"], bank: ["thông báo thanh toán", "payment alert"],
  story: ["ảnh chụp story", "story screenshot"], voice: ["ghi âm", "recording"], location: ["định vị", "location pin"],
};
export type Reaction = "tears" | "pleading" | "anger" | "defensive" | "question" | "steady";
export function reactionFor(line: NarrLine): Reaction {
  const text = line.text ?? "";
  if (/cry|sob|tears|khóc|nức nở|nước mắt/i.test(text)) return "tears";
  if (/sorry|forgive|please|beg|xin lỗi|tha thứ|xin bạn|năn nỉ/i.test(text)) return "pleading";
  if (/shut up|how dare|mind your|im đi|câm|đừng xen/i.test(text)) return "anger";
  if (line.lying) return "defensive";
  if (text.includes("?")) return "question";
  return "steady";
}

function stakes(id: string | undefined, seat: NarrSeat, en: boolean): string {
  const known = id ? STAKES[id] : undefined;
  if (known) return known[en ? 1 : 0];
  return en ? (seat === "me" ? "They need your explanation before deciding whether to stay." : "Their friendship hangs on an explanation neither has accepted.")
    : (seat === "me" ? "Họ cần bạn giải thích trước khi quyết định ở lại." : "Tình bạn đang chờ một lời giải thích mà cả hai chưa chấp nhận.");
}

export function openingNarration(seat: NarrSeat, accused: string, cast: string[], lang: NarrLang, scenarioId?: string): Narration {
  const en = lang === "en";
  const who = cast.join(" & ");
  const facts = storyFacts(seat, scenarioId ?? "", cast, lang);
  const text = facts || (en ? `${who} turn to you. ${stakes(scenarioId, seat, en)}` : `${who} quay sang bạn. ${stakes(scenarioId, seat, en)}`);
  return { title: en ? seat === "me" ? "Chapter 1 · Caught" : "Chapter 1 · Taking sides" : seat === "me" ? "Chương 1 · Bị bắt bài" : "Chương 1 · Chọn phe", text, nudge: en ? seat === "me" ? "What will you tell them?" : "Ask what doesn't add up." : seat === "me" ? "Bạn sẽ giải thích thế nào?" : "Hỏi điều không khớp." };
}

export function beatNarration(o: { seat: NarrSeat; lines: NarrLine[]; round: number; heat: number; lang: NarrLang; seed: number; scenarioId?: string; accused?: string; userMove?: string }): Narration | null {
  const last = o.lines.at(-1);
  if (!last) return null;
  const en = o.lang === "en";
  const proof = o.lines.find((line) => line.evidence);
  const focus = o.lines.find((line) => reactionFor(line) === "tears" || reactionFor(line) === "pleading") ?? o.lines.find((line) => line.lying) ?? last;
  const n = focus.speaker;
  const reaction = reactionFor(focus);
  const scenes: Record<Reaction, Pair> = {
    tears: [`${n} nghẹn ngào, cố nói tiếp qua tiếng nấc.`, `${n} struggles through a sob, trying to finish the sentence.`],
    pleading: [
      [`${n} hạ giọng, lời xin lỗi dồn dập như sợ bạn rời nhóm.`, `${n} níu cuộc trò chuyện bằng một lời năn nỉ nữa, không còn vẻ tự tin ban đầu.`, `${n} bỏ lời chống chế để xin thêm một cơ hội; câu chữ trở nên dè dặt.`][o.round % 3] ?? `${n} xin bạn nghe hết.`,
      [`${n}'s voice softens; the apologies tumble out, afraid you'll leave the chat.`, `${n} clings to the conversation with another plea, the earlier confidence gone.`, `${n} trades the argument for one more chance; the words turn tentative.`][o.round % 3] ?? `${n} asks you to hear them out.`
    ],
    anger: [`${n} bật lại, từng chữ sắc lạnh thay cho lời giải thích.`, `${n} snaps back, each word sharper than the last, avoiding the explanation.`],
    defensive: [`${n} vội bào chữa, câu sau lấp liếm câu trước.`, `${n} rushes into another excuse, trying to patch the last one.`],
    question: [`${n} hỏi thẳng, không còn để lời nói đùa lấp chỗ trống.`, `${n} asks directly, leaving no room for another joke to dodge the question.`],
    steady: [o.seed % 2 ? `${n} nói chậm lại, nhưng vẫn giữ nguyên lời chất vấn.` : `${n} bỏ giọng nhẹ nhàng; lời nhắn lần này ngắn và cứng.`, o.seed % 2 ? `${n} slows down but doesn't withdraw the challenge.` : `${n} drops the gentle tone; this reply is short and clipped.`],
  };
  const evidence = proof?.evidence ? proofNames[proof.evidence.kind] : undefined;
  const scene = scenes[reaction][en ? 1 : 0];
  // Keep responsibility fixed: emotion is inferred from the exchange, not a new accusation.
  const consequence = en
    ? o.seat === "me"
      ? reaction === "tears" ? `${stakes(o.scenarioId, o.seat, true)} They are waiting for you to take responsibility.`
        : reaction === "anger" ? `${stakes(o.scenarioId, o.seat, true)} Their argument does not settle your part in it.`
        : evidence ? `The ${evidence[1]} backs the confrontation. They need your explanation, not another accusation.`
        : "Neither has accepted your explanation. What you say next may decide whether they stay."
      : "Their accounts still clash. You can question either of them before taking a side."
    : o.seat === "me"
      ? reaction === "tears" ? `${stakes(o.scenarioId, o.seat, false)} Họ đang chờ bạn nhận trách nhiệm.`
        : reaction === "anger" ? `${stakes(o.scenarioId, o.seat, false)} Họ cãi nhau không giải quyết được phần trách nhiệm của bạn.`
        : evidence ? `${evidence[0]} củng cố lời chất vấn. Họ cần bạn giải thích, không phải tố thêm ai.`
        : "Cả hai chưa tin lời giải thích. Câu trả lời tiếp theo có thể quyết định họ ở lại hay rời đi."
      : "Lời kể của họ vẫn mâu thuẫn. Bạn có thể hỏi cả hai trước khi chọn phe.";
  const nudge = en ? o.seat === "me" ? "Explain—or own it." : "Whose account fits?" : o.seat === "me" ? "Giải thích—hoặc nhận lỗi." : "Lời kể của ai khớp?";
  const admitted = o.seat === "me" && hasAdmission(o.userMove ?? "");
  return { title: en ? `Chapter ${Math.min(8, o.round + 1)}` : `Chương ${Math.min(8, o.round + 1)}`, text: `${scene} ${admitted ? en ? "You've admitted the lie. Now they need to know whether trusting you again would only hurt them twice." : "Bạn đã nhận lời nói dối. Giờ họ cần biết tin bạn lần nữa có khiến họ đau thêm không." : consequence}`, nudge: admitted ? en ? "What will you do to repair this?" : "Bạn sẽ làm gì để sửa sai?" : nudge };
}

export function suspicionMood(v: number): "calm" | "sweaty" | "busted" {
  return v >= 70 ? "busted" : v >= 45 ? "sweaty" : "calm";
}
export function watchUrl(origin: string, roomId: string) { return `${origin}/watch/${roomId}`; }
