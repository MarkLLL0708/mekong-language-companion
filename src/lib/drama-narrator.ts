/** Novel-style narrator beats for the Drama Room. Pure + deterministic per seed so it stays testable. */
export type NarrSeat = "me" | "them" | "watch";
export type NarrLang = "vi" | "en";
export type NarrLine = { speaker: string; lying?: boolean; evidence?: { kind: string } | undefined };
export type Narration = { title: string; text: string; nudge: string };

const pick = <T,>(arr: readonly T[], seed: number): T => arr[Math.abs(seed) % arr.length]!;

const PROOF_NAME: Record<string, [string, string]> = {
  grab: ["cuốc Grab", "the Grab ride"], bill: ["tấm hóa đơn", "the receipt"], bank: ["biến động số dư", "the bank alert"],
  story: ["cái story", "the Instagram story"], voice: ["đoạn ghi âm", "the voice note"], location: ["vị trí định vị", "the live location"],
};

export function openingNarration(seat: NarrSeat, accused: string, cast: string[], lang: NarrLang): Narration {
  const en = lang === "en";
  const others = cast.join(en ? " & " : " & ");
  if (seat === "them") return en
    ? { title: "Chapter 1 · The excuse", text: `Your phone lights up. It's ${accused}. The message arrives too fast, too sweet — like it was rehearsed.`, nudge: "Do you believe it?" }
    : { title: "Chương 1 · Lời bào chữa", text: `Điện thoại sáng lên. Là ${accused}. Tin nhắn tới quá nhanh, quá ngọt — như đã tập trước.`, nudge: "Bạn có tin không?" };
  if (seat === "me") return en
    ? { title: "Chapter 1 · Caught", text: `${others} just found each other. One group chat. Every lie you told is about to collide.`, nudge: "Talk your way out." }
    : { title: "Chương 1 · Bị bắt bài", text: `${others} vừa phát hiện ra nhau. Chung một nhóm chat. Mọi lời nói dối của bạn sắp va vào nhau.`, nudge: "Tự cứu mình đi." };
  return en
    ? { title: "Chapter 1 · Front row seat", text: `${others} are at war — and both of them want you on their side.`, nudge: "Pick a side… or stir the pot." }
    : { title: "Chương 1 · Ghế hàng đầu", text: `${others} đang chiến tranh — và ai cũng muốn kéo bạn về phe mình.`, nudge: "Chọn phe… hoặc đổ thêm dầu." };
}

/** Caption shown after each batch of character messages: what just happened + what's at stake. */
export function beatNarration(o: { seat: NarrSeat; lines: NarrLine[]; round: number; heat: number; crasher?: string; lang: NarrLang; seed: number }): Narration | null {
  const en = o.lang === "en";
  const ch = Math.min(8, o.round + 1);
  const title = en ? `Chapter ${ch}` : `Chương ${ch}`;
  const proof = o.lines.find((l) => l.evidence);
  const liar = o.lines.find((l) => l.lying);
  const nudges = o.seat === "me"
    ? (en ? ["Your story has to hold.", "One slip and it's over.", "Deny, confess, or flip it on them?"] : ["Câu chuyện của bạn phải khớp.", "Hớ một câu là xong.", "Chối, nhận, hay lật ngược thế cờ?"])
    : o.seat === "them"
    ? (en ? ["Push harder — or let them dig deeper?", "Ask the one question they can't dodge.", "Call it out."] : ["Ép thêm — hay để họ tự đào hố?", "Hỏi câu mà họ không né được.", "Vạch mặt đi."])
    : (en ? ["Whose side are you on?", "Throw in one line and watch it explode.", "Stir the pot."] : ["Bạn đứng về phe ai?", "Ném một câu rồi xem nổ.", "Đổ thêm dầu đi."]);
  const nudge = pick(nudges, o.seed);
  if (o.crasher) return { title, nudge, text: en
    ? `Nobody invited ${o.crasher}. And ${o.crasher} didn't come empty-handed.`
    : `Không ai mời ${o.crasher}. Và ${o.crasher} không đến tay không.` };
  if (proof?.evidence) { const [vi, e] = PROOF_NAME[proof.evidence.kind] ?? ["bằng chứng", "the proof"]; return { title, nudge, text: en
    ? `${proof.speaker} slams ${e} on the table. The chat goes dead silent.`
    : `${proof.speaker} đập ${vi} lên bàn. Cả nhóm chat im phăng phắc.` }; }
  if (liar) return { title, nudge, text: en
    ? pick([`${liar.speaker}'s hands are shaking. That story doesn't add up.`, `${liar.speaker} answered too quickly. Way too quickly.`, `Something in ${liar.speaker}'s voice just cracked.`], o.seed)
    : pick([`Tay ${liar.speaker} đang run. Câu chuyện này không khớp.`, `${liar.speaker} trả lời nhanh quá. Nhanh đến đáng ngờ.`, `Giọng ${liar.speaker} vừa chùng xuống.`], o.seed) };
  const s = o.lines[o.lines.length - 1]?.speaker ?? "";
  if (o.heat >= 70) return { title, nudge, text: en ? "This isn't an argument anymore. It's a war." : "Đây không còn là cãi nhau nữa. Là chiến tranh." };
  return { title, nudge, text: en
    ? pick([`${s} holds eye contact a second too long. Waiting for you.`, `The temperature in the room just went up.`, `Everyone's typing. Nobody's sending.`], o.seed)
    : pick([`${s} nhìn bạn lâu hơn một nhịp. Đang chờ bạn.`, `Không khí vừa nóng thêm một độ.`, `Ai cũng đang gõ. Chưa ai dám gửi.`], o.seed) };
}

/** Mood shown instead of numeric suspicion meters. */
export function suspicionMood(v: number): "calm" | "sweaty" | "busted" {
  return v >= 70 ? "busted" : v >= 45 ? "sweaty" : "calm";
}

export function watchUrl(origin: string, roomId: string) { return `${origin}/watch/${roomId}`; }
