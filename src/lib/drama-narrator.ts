/** Story beats are grounded in the selected conflict and the messages just shown. */
export type NarrSeat = "me" | "them" | "watch";
export type NarrLang = "vi" | "en";
export type NarrLine = { speaker: string; text?: string; lying?: boolean; evidence?: { kind: string } | undefined };
export type Narration = { title: string; text: string; nudge: string };
type Pair = readonly [string, string];

// The unresolved contradiction, not a recap of the entire scenario.
const STAKES: Record<string, Pair> = {
  birthday: ["Bạn chờ ở bàn sinh nhật; lời ‘kẹt ở công ty’ vẫn chưa giải thích được bữa tối bên ngoài.", "You waited at your birthday table; being ‘stuck at work’ still doesn't explain the dinner out."],
  cousin: ["Gọi là ‘em họ’ không giải thích được lời nhắn nhớ nhung ấy.", "Calling them a cousin doesn't explain that intimate message."],
  "grab-driver": ["Lời giải thích ‘giao đồ ăn’ không khớp với chuyến xe đến khách sạn.", "The food-delivery excuse doesn't fit the ride to a hotel."],
  lipstick: ["Cái ôm của mẹ không giải thích được món quà son và nước hoa.", "A goodbye hug from mom doesn't explain the lipstick-and-perfume gift."],
  overtime: ["Lời ‘tăng ca’ đang đối mặt với định vị ở quán bia.", "The overtime excuse is up against a location at a bar."],
  "dating-app": ["Lời ‘xóa app rồi’ không giải thích được hồ sơ vẫn tìm người yêu.", "The ‘deleted the app’ excuse doesn't explain a profile still looking for love."],
  ex: ["Trả chìa khóa đâu cần ngồi uống cà phê lâu đến vậy.", "Returning keys doesn't explain lingering over coffee with an ex."],
  "close-friends": ["Điều cần trả lời là vì sao story đó bị giấu riêng khỏi bạn.", "The question is why that story was hidden specifically from you."],
  flight: ["Chuyến thăm bà không giải thích được vé đôi và phòng khách sạn.", "Visiting grandma doesn't explain the paired tickets and hotel room."],
  money: ["Tiền sửa xe của bạn lại trùng với món quà cho người khác.", "Your repair money matches a gift bought for someone else."],
  "double-dinner": ["Bữa tối công việc bạn kể không khớp với bàn hẹn hò dưới ánh nến.", "Your client-dinner story doesn't fit a candlelit date."],
  asleep: ["Lời chúc ngủ ngon của bạn không khớp với story đi chơi khuya.", "Your goodnight message doesn't fit the late-night story."],
  "wrong-name": ["Cái tên bạn gọi trong ghi âm vẫn chưa được giải thích.", "The other name in your voice note still needs explaining."],
  "same-flowers": ["Tấm thiệp ‘duy nhất’ được gửi cho cả hai người.", "The ‘only you’ card went to both lovers."],
  "second-phone": ["Tên liên hệ giả không che được lời nhắn nhớ môi bạn.", "The fake contact name doesn't hide the message about missing your lips."],
  "business-trip": ["Chuyến công tác bạn kể không giải thích được người yêu đi cùng.", "Your work-trip story doesn't explain a lover on the same booking."],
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
  return en ? (seat === "me" ? "They need your explanation before deciding whether to stay." : seat === "them" ? "You still need an honest explanation before deciding whether to trust them." : "Their friendship hangs on an explanation neither has accepted.")
    : (seat === "me" ? "Họ cần bạn giải thích trước khi quyết định ở lại." : seat === "them" ? "Bạn cần lời giải thích thật trước khi quyết định tin hay không." : "Tình bạn đang chờ một lời giải thích mà cả hai chưa chấp nhận.");
}

export function openingNarration(seat: NarrSeat, accused: string, cast: string[], lang: NarrLang, scenarioId?: string): Narration {
  const en = lang === "en";
  const who = cast.join(" & ");
  const text = en
    ? seat === "them" ? `${accused}'s excuse arrives before an apology. ${stakes(scenarioId, seat, en)}` : seat === "me" ? `${who} stop arguing with each other and turn to you. ${stakes(scenarioId, seat, en)}` : `${who} pull you into their argument. ${stakes(scenarioId, seat, en)}`
    : seat === "them" ? `${accused} gửi lời bào chữa trước cả lời xin lỗi. ${stakes(scenarioId, seat, en)}` : seat === "me" ? `${who} ngừng cãi nhau, quay sang chất vấn bạn. ${stakes(scenarioId, seat, en)}` : `${who} kéo bạn vào cuộc cãi vã. ${stakes(scenarioId, seat, en)}`;
  return { title: en ? seat === "them" ? "Chapter 1 · The excuse" : seat === "me" ? "Chapter 1 · Caught" : "Chapter 1 · Taking sides" : seat === "them" ? "Chương 1 · Lời bào chữa" : "Chương 1 · Bị bắt bài", text, nudge: en ? seat === "me" ? "What will you tell them?" : "Ask what doesn't add up." : seat === "me" ? "Bạn sẽ giải thích thế nào?" : "Hỏi điều không khớp." };
}

export function beatNarration(o: { seat: NarrSeat; lines: NarrLine[]; round: number; heat: number; lang: NarrLang; seed: number; scenarioId?: string; accused?: string }): Narration | null {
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
  // Opening establishes the conflict. Later beats follow the actual exchange instead of retelling it.
  const excerpt = (focus.text ?? "").replace(/\[[^\]]*\]|[“”"]/g, "").trim().split(/\s+/).slice(0, 9).join(" ").replace(/[.!?…]+$/, "");
  const consequence = o.round === 0 ? stakes(o.scenarioId, o.seat, en)
    : evidence && excerpt ? (en ? reaction === "pleading"
      ? `The ${evidence[1]} remains beside “${excerpt}…”; you can accept the apology without accepting the excuse.`
      : `The ${evidence[1]} puts “${excerpt}…” under scrutiny; ${o.seat === "me" ? "they want your explanation" : o.seat === "watch" ? "you can question either side" : "you can press for the missing detail"}.`
      : reaction === "pleading" ? `${evidence[0]} vẫn nằm cạnh “${excerpt}…”; bạn có thể nhận lời xin lỗi mà không tin lời bào chữa.` : `${evidence[0]} khiến “${excerpt}…” bị nghi ngờ; ${o.seat === "me" ? "họ cần bạn giải thích" : o.seat === "watch" ? "bạn có thể hỏi cả hai" : "bạn có thể hỏi thẳng chi tiết còn thiếu"}.`)
    : reaction === "pleading" && excerpt ? (en ? o.seat === "me" ? `“${excerpt}…” asks you to repair the trust you broke, not invent another alibi.` : o.seat === "watch" ? `“${excerpt}…” asks for reconciliation; you can still demand an honest explanation.` : `“${excerpt}…” asks you for another chance; you don't have to grant it before hearing the truth.` : o.seat === "me" ? `“${excerpt}…” đòi bạn hàn gắn lòng tin, không phải bịa thêm lời bào chữa.` : `“${excerpt}…” xin thêm một cơ hội; bạn vẫn có quyền đòi sự thật trước.`)
    : excerpt ? (en ? `“${excerpt}…” is the claim ${o.seat === "me" ? "you must answer before they believe you" : o.seat === "them" ? `${o.accused || n} must explain before you can trust them` : "you can challenge before choosing a side"}.` : `“${excerpt}…” là điều ${o.seat === "me" ? "bạn phải trả lời trước khi họ tin bạn" : o.seat === "them" ? `${o.accused || n} phải giải thích trước khi bạn tin lại` : "bạn có thể hỏi lại trước khi chọn phe"}.`)
    : stakes(o.scenarioId, o.seat, en);
  const nudge = en
    ? o.seat === "me" ? "Explain the mismatch—or own it." : o.seat === "watch" ? "Ask whose explanation fits." : reaction === "pleading" ? "Is that apology enough for you?" : "Ask them to explain the mismatch."
    : o.seat === "me" ? "Giải thích chỗ không khớp—hoặc nhận lỗi." : o.seat === "watch" ? "Hỏi lời giải thích của ai khớp." : reaction === "pleading" ? "Lời xin lỗi đó đã đủ với bạn chưa?" : "Bảo họ giải thích chỗ không khớp.";
  return { title: en ? `Chapter ${Math.min(8, o.round + 1)}` : `Chương ${Math.min(8, o.round + 1)}`, text: `${scene} ${consequence}`, nudge };
}

export function suspicionMood(v: number): "calm" | "sweaty" | "busted" {
  return v >= 70 ? "busted" : v >= 45 ? "sweaty" : "calm";
}
export function watchUrl(origin: string, roomId: string) { return `${origin}/watch/${roomId}`; }
