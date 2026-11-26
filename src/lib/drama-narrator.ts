/** Novel-style narrator beats for the Drama Room. Pure + deterministic per seed so it stays testable. */
export type NarrSeat = "me" | "them" | "watch";
export type NarrLang = "vi" | "en";
export type NarrLine = { speaker: string; lying?: boolean; evidence?: { kind: string } | undefined };
export type Narration = { title: string; text: string; nudge: string };

const pick = <T,>(arr: readonly T[], seed: number): T => arr[Math.abs(seed) % arr.length]!;

export function openingNarration(seat: NarrSeat, accused: string, cast: string[], lang: NarrLang): Narration {
  const en = lang === "en";
  const others = cast.join(" & ");
  if (seat === "them") return en
    ? { title: "Chapter 1 · The excuse", text: `It's late. The room is dark except for your phone, glowing on the pillow. ${accused}'s name flashes across the screen. The message arrives too fast, too sweet — every word polished, like it was rehearsed in front of a mirror. Your stomach tightens. Something isn't right.`, nudge: "Do you believe it?" }
    : { title: "Chương 1 · Lời bào chữa", text: `Đêm đã khuya. Căn phòng tối om, chỉ còn màn hình điện thoại sáng trên gối. Tên ${accused} hiện lên. Tin nhắn tới quá nhanh, quá ngọt — từng chữ trau chuốt như đã tập trước gương. Bụng bạn thắt lại. Có gì đó không ổn.`, nudge: "Bạn có tin không?" };
  if (seat === "me") return en
    ? { title: "Chapter 1 · Caught", text: `Your phone buzzes once. Then again. Then it won't stop. ${others} have found each other — and now they're in the same group chat, waiting for you. Your palms go cold. Every little lie you told is about to collide.`, nudge: "Talk your way out." }
    : { title: "Chương 1 · Bị bắt bài", text: `Điện thoại rung một lần. Rồi lần nữa. Rồi không dừng. ${others} đã tìm ra nhau — và giờ đang chung một nhóm chat, chờ bạn. Lòng bàn tay bạn lạnh toát. Mọi lời nói dối nhỏ sắp va vào nhau.`, nudge: "Tự cứu mình đi." };
  return en
    ? { title: "Chapter 1 · Front row seat", text: `You slip into the chat quietly. ${others} are already mid-war — sharp words, long pauses, the kind of silence that hurts. Both of them notice you at the same time. Both want you on their side.`, nudge: "Pick a side… or stir the pot." }
    : { title: "Chương 1 · Ghế hàng đầu", text: `Bạn lặng lẽ vào nhóm. ${others} đã cãi nhau nảy lửa — câu chữ sắc lẹm, những khoảng lặng nhói lòng. Cả hai cùng lúc nhận ra bạn. Ai cũng muốn kéo bạn về phe mình.`, nudge: "Chọn phe… hoặc đổ thêm dầu." };
}

const PROOF_SCENE: Record<string, [(n: string) => string, (n: string) => string]> = {
  grab: [(n) => `${n} gửi ảnh chụp cuốc Grab. Điểm đến hiện rõ mồn một. Không ai gõ gì. Chỉ còn tiếng tim đập thình thịch.`, (n) => `${n} slams the Grab ride on the table. The chat goes dead silent.`],
  bill: [(n) => `${n} thả tấm hóa đơn vào nhóm — hai ly, hai món, một bàn hai người. Tay ai đó run lên trên bàn phím.`, (n) => `${n} drops the receipt into the chat — two drinks, two plates, a table for two. Somewhere, someone's hands start shaking over the keyboard.`],
  bank: [(n) => `Thông báo ngân hàng hiện lên giữa nhóm chat như một cái tát. ${n} không nói gì, chỉ để nó nằm đó.`, (n) => `The bank alert lands in the chat like a slap. ${n} says nothing — just lets it sit there, glowing.`],
  story: [(n) => `${n} chụp màn hình cái story "Bạn thân" lẽ ra không ai được thấy. Tiếng cười trong ảnh bỗng nghe thật đau.`, (n) => `${n} screenshots the Close Friends story nobody was meant to see. The laughter in that photo suddenly sounds cruel.`],
  voice: [(n) => `${n} bấm gửi đoạn ghi âm. Tiếng nhạc, tiếng cười khúc khích, rồi một giọng thì thầm. Cả nhóm nín thở nghe lại lần nữa.`, (n) => `${n} hits send on the recording. Music, a giggle, then a whisper. Everyone holds their breath and plays it again.`],
  location: [(n) => `${n} gửi định vị trực tiếp. Chấm xanh nhỏ xíu nằm đó — ở nơi lẽ ra không ai ở đó cả.`, (n) => `${n} shares the live location. A tiny blue dot, pulsing — somewhere nobody was supposed to be.`],
};

/** Caption shown after each batch of character messages: vivid scene + what's at stake. */
export function beatNarration(o: { seat: NarrSeat; lines: NarrLine[]; round: number; heat: number; crasher?: string; lang: NarrLang; seed: number }): Narration | null {
  const en = o.lang === "en";
  const li = en ? 1 : 0;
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
    ? `Nobody invited ${o.crasher}. The name pops into the chat like a door kicked open. ${o.crasher} doesn't say hello — and didn't come empty-handed.`
    : `Không ai mời ${o.crasher}. Cái tên bật vào nhóm như cánh cửa bị đạp tung. ${o.crasher} không chào ai — và không đến tay không.` };
  if (proof?.evidence) { const sc = PROOF_SCENE[proof.evidence.kind]; return { title, nudge, text: sc ? sc[li](proof.speaker) : en ? `${proof.speaker} drops the proof. Silence.` : `${proof.speaker} tung bằng chứng. Im lặng.` }; }
  if (liar) { const n = liar.speaker; return { title, nudge, text: en
    ? pick([`${n}'s voice trembles. The typing bubble appears, vanishes, appears again. That story doesn't add up — and ${n} knows it.`, `${n} answered too quickly. Way too quickly. Eyes darting, laughing a little too loud, like a kid caught with a hand in the jar.`, `Something in ${n}'s voice just cracked. A long breath. Tears pricking — real, or rehearsed?`], o.seed)
    : pick([`Giọng ${n} run run. Dấu "đang gõ" hiện lên, biến mất, rồi lại hiện. Câu chuyện không khớp — và ${n} biết điều đó.`, `${n} trả lời nhanh quá. Nhanh đến đáng ngờ. Mắt đảo liên hồi, cười to hơn bình thường, như đứa trẻ bị bắt quả tang.`, `Giọng ${n} vừa nghẹn lại. Một hơi thở dài. Nước mắt chực trào — thật, hay diễn?`], o.seed) }; }
  const s = o.lines[o.lines.length - 1]?.speaker ?? "";
  if (o.heat >= 70) return { title, nudge, text: en
    ? pick([`${s} is crying so hard now, voice shaking between every word. This isn't an argument anymore. It's a war — and you're standing in the middle of it.`, `Messages fly faster than anyone can read. Someone's furious, someone's sobbing. No one is backing down.`], o.seed)
    : pick([`${s} khóc nấc, giọng run lên giữa từng chữ. Đây không còn là cãi nhau nữa. Là chiến tranh — và bạn đang đứng giữa.`, `Tin nhắn bay nhanh hơn ai đọc kịp. Người giận run, người nức nở. Không ai chịu lùi.`], o.seed) };
  return { title, nudge, text: en
    ? pick([`${s} goes quiet. Arms crossed, jaw tight, staring at the screen — waiting for you to say something.`, `The air in the chat gets heavier. ${s} bites a lip, deletes a message, then types again.`, `Everyone's typing. Nobody's sending. You can almost hear them breathing.`], o.seed)
    : pick([`${s} im lặng. Khoanh tay, nghiến răng, nhìn chằm chằm màn hình — chờ bạn lên tiếng.`, `Không khí nặng trĩu. ${s} cắn môi, xóa tin nhắn, rồi gõ lại.`, `Ai cũng đang gõ. Chưa ai dám gửi. Gần như nghe được tiếng thở.`], o.seed) };
}

/** Mood shown instead of numeric suspicion meters. */
export function suspicionMood(v: number): "calm" | "sweaty" | "busted" {
  return v >= 70 ? "busted" : v >= 45 ? "sweaty" : "calm";
}

export function watchUrl(origin: string, roomId: string) { return `${origin}/watch/${roomId}`; }
