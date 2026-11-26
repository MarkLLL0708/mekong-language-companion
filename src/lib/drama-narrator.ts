import { hasAdmission, storyFacts } from "./drama-story";
/** Story beats are grounded in the selected conflict and the messages just shown. */
export type NarrSeat = "me" | "watch";
export type NarrLang = "vi" | "en";
export type NarrLine = { speaker: string; text?: string; lying?: boolean; bpm?: number; evidence?: { kind: string } | undefined };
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
export type Reaction = "tears" | "shock" | "pleading" | "anger" | "sarcasm" | "defensive" | "question" | "cold";
// Cues are broad on purpose: natural dialogue rarely says "I'm sobbing", so emoji, punctuation and hurt words count.
const CUES: [Exclude<Reaction, "defensive" | "question" | "cold">, RegExp][] = [
  ["tears", /cry|crying|sob|tears|heartbroken|broke my heart|it hurts|hurt me|i trusted|😭|😢|🥺|💔|khóc|nức nở|nước mắt|đau lắm|đau quá|tan nát|tin anh|tin em|tin bạn/i],
  ["pleading", /sorry|forgive|please|beg|hear me out|xin lỗi|tha thứ|xin bạn|năn nỉ|nghe em|nghe anh/i],
  ["anger", /shut up|how dare|mind your|liar|disgusting|unbelievable|🤬|😡|😤|im đi|câm|đừng xen|xạo|đồ tồi|đồ khốn|quá đáng/i],
  ["shock", /what\?!|wait,? what|no way|seriously\?|are you kidding|you're kidding|can't believe|😳|😱|🤯|trời ơi|cái gì|thật hả|thật không|không thể nào|hả\?!/i],
  ["sarcasm", /lol|haha|wow|great job|congrats|sure,|of course you|🙄|😏|🙂|giỏi ghê|hay ghê|ghê chưa|chúc mừng|ha ha/i],
];
export function reactionFor(line: NarrLine): Reaction {
  const text = line.text ?? "";
  for (const [reaction, cue] of CUES) if (cue.test(text)) return reaction;
  if (line.lying || (line.bpm ?? 0) >= 135) return "defensive";
  if (text.includes("?")) return "question";
  return "cold";
}

// Each beat paints a body, a voice and a private space, so the reader can picture the moment.
const SCENES: Record<Reaction, readonly Pair[]> = {
  tears: [
    ["{n} cố gõ tiếp nhưng ngón tay run đến mức gõ sai từng chữ. Nước mắt rơi xuống màn hình, {n} lau đi rồi lại nhòe.", "{n} tries to keep typing, but {her} fingers shake so badly every word comes out wrong. A tear lands on the screen; {she} wipes it away and it blurs again."],
    ["Giọng {n} vỡ ra giữa câu trong tin nhắn thoại, rồi im bặt. Chỉ còn tiếng thở nghẹn, như đang cố không khóc thành tiếng.", "{n}'s voice cracks halfway through the voice note, then stops. All that's left is a choked breath, like {she's} trying not to sob out loud."],
    ["{n} ôm gối ngồi co ro trên giường, mắt đỏ hoe. Mỗi lần đọc lại tin nhắn cũ của bạn, ngực {n} thắt lại thêm một chút.", "{n} sits curled up on the bed, hugging a pillow, eyes red and swollen. Every old message from you {she} scrolls past makes {her} chest tighten a little more."],
  ],
  shock: [
    ["{n} sững người. Điện thoại suýt tuột khỏi tay, miệng mở ra nhưng không thốt được chữ nào.", "{n} freezes. The phone nearly slips from {her} hand; {her} mouth opens, but nothing comes out."],
    ["Màn hình của {n} sáng mãi mà không có chữ nào. Ba chấm hiện lên, biến mất, rồi lại hiện lên — {n} vẫn chưa tin nổi.", "{n}'s screen stays lit with nothing on it. The three dots appear, vanish, appear again — {she} still can't believe it."],
    ["Tim {n} như rơi xuống. {n} đọc lại tin nhắn ba lần, mong là mình hiểu nhầm.", "{n}'s heart drops. {She} reads the message three times, hoping {she} got it wrong."],
  ],
  pleading: [
    ["{n} hạ hết tự trọng xuống. Giọng nhỏ dần, run run, như sợ chỉ cần nói sai một chữ là mất bạn.", "{n} lets {her} pride go. Her voice gets smaller, shakier, as if one wrong word will lose you for good."],
    ["{n} gõ rồi xóa, gõ rồi xóa. Cuối cùng chỉ gửi được một lời xin ngắn ngủi, đầy hoảng sợ.", "{n} types and deletes, types and deletes. In the end {she} sends just one short, frightened plea."],
  ],
  anger: [
    ["Má {n} nóng bừng. {n} đập điện thoại xuống bàn, rồi cầm lên gõ liền một tràng, không thèm sửa lỗi chính tả.", "{n}'s cheeks burn. {She} slams the phone on the table, then grabs it and fires off a burst of messages without fixing a single typo."],
    ["{n} cười khẩy, nhưng hàm siết chặt. Cơn giận chỉ đang che đi việc {n} bị tổn thương đến mức nào.", "{n} lets out a bitter laugh, jaw clenched tight. The anger is only covering how badly {she's} been hurt."],
    ["{n} đứng bật dậy, đi qua đi lại trong phòng. Từng chữ gửi đi lạnh và sắc như dao.", "{n} jumps up and paces the room. Every word {she} sends is cold and sharp as glass."],
  ],
  sarcasm: [
    ["{n} nhếch môi, nhưng đôi mắt thì không cười. Câu đùa mỉa mai là bức tường cuối cùng để {n} không gục ngã.", "{n} smirks, but {her} eyes aren't laughing. The sarcasm is the last wall keeping {her} from falling apart."],
    ["{n} giả vờ bình thản, thậm chí còn thả một icon. Ai cũng thấy tay {n} đang run.", "{n} acts unbothered, even drops an emoji. Anyone could see {her} hand is trembling."],
  ],
  defensive: [
    ["{n} vội vàng chống chế, nói nhanh hơn bình thường. Mỗi lời giải thích lại để lộ thêm một vết nứt.", "{n} rushes to defend {herself}, talking faster than usual. Every explanation shows another crack."],
    ["Nhịp tim {n} đập thình thịch. {n} né ánh mắt mọi người, cười gượng như thể chuyện chẳng có gì.", "{n}'s heart is pounding. {She} avoids everyone's eyes and forces a laugh, as if it's nothing."],
  ],
  question: [
    ["{n} nhìn thẳng vào màn hình, giọng trầm xuống. Không còn chỗ cho lời đùa nữa — {n} cần sự thật.", "{n} stares straight at the screen, voice dropping low. No more room for jokes — {she} needs the truth."],
    ["{n} hít một hơi thật sâu trước khi hỏi. Câu hỏi ngắn, nhưng nghe ra được nỗi sợ câu trả lời.", "{n} takes a deep breath before asking. The question is short, but you can hear how scared {she} is of the answer."],
  ],
  cold: [
    ["{n} bỗng im lặng đến đáng sợ. Tin nhắn trả lời ngắn cụt, không emoji, không 'yêu', không gì cả.", "{n} goes frighteningly quiet. Her reply is short and flat — no emoji, no 'babe', nothing."],
    ["Có gì đó trong {n} vừa tắt đi. Giọng {n} bình thản đến lạnh người, như đã bắt đầu buông tay.", "Something in {n} just switched off. Her calm is chilling, like {she's} already starting to let go."],
  ],
};

// A second character's private reaction makes the scene feel shared, not a monologue.
const ASIDES: Record<Reaction, readonly Pair[]> = {
  tears: [["{o} cũng đỏ mắt, quay mặt đi để không ai thấy.", "{o}'s eyes are wet too; {she} turns away so no one sees."]],
  shock: [["{o} lặng người nhìn theo, chưa biết nên đứng về phía ai.", "{o} watches in stunned silence, unsure whose side to be on."]],
  pleading: [["{o} khoanh tay, chẳng hề mềm lòng.", "{o} crosses {her} arms, not softening one bit."]],
  anger: [["{o} khựng lại, rồi cũng bắt đầu sôi máu.", "{o} flinches, then starts to boil over too."]],
  sarcasm: [["{o} nghiến răng, biết câu đó cũng nhắm vào mình.", "{o} grits {her} teeth, knowing that jab was meant for {her} too."]],
  defensive: [["{o} nheo mắt, không tin một chữ nào.", "{o} narrows {her} eyes, not buying a word."]],
  question: [["{o} cũng nín thở chờ câu trả lời.", "{o} holds {her} breath, waiting for your answer too."]],
  cold: [["{o} nhận ra sự im lặng đó còn đáng sợ hơn tiếng hét.", "{o} realizes that silence is scarier than any shouting."]],
};

// Act-based stakes so the story moves forward instead of repeating one footer.
const ACTS_ME: readonly (readonly Pair[])[] = [
  [["Sự thật vừa lộ ra. Bạn còn một cơ hội để nói trước khi họ tự kết luận.", "The truth just slipped out. You have one chance to speak before they decide for themselves."]],
  [["Lời bào chữa đầu tiên đã rạn. Họ đang chờ xem bạn chọn nói thật hay nói dối tiếp.", "Your first excuse has cracked. They're waiting to see if you'll tell the truth or lie again."], ["Cả hai đều cảm thấy mình bị lừa. Mỗi chữ bạn gửi sẽ bị soi kỹ.", "Both of them feel played. Every word you send will be picked apart."]],
  [["Giờ họ không chỉ giận bạn — họ bắt đầu ghen với nhau.", "Now they're not just angry at you — they're jealous of each other."], ["Câu hỏi không còn là 'chuyện gì đã xảy ra', mà là 'ai mới là người bạn thật sự chọn'.", "The question is no longer 'what happened' — it's 'who do you actually choose'."]],
  [["Đây là điểm vỡ. Một câu nữa thôi, có thể có người rời khỏi nhóm chat mãi mãi.", "This is the breaking point. One more line, and someone might leave this chat for good."]],
];
const ACTS_WATCH: readonly (readonly Pair[])[] = [
  [["Hai phiên bản câu chuyện vừa va vào nhau. Bạn là người duy nhất cả hai còn muốn nghe.", "Two versions of the story just collided. You're the only one both still want to hear."]],
  [["Tình bạn bắt đầu rạn. Cả hai đều liếc sang bạn, chờ bạn lên tiếng.", "The friendship is cracking. Both keep glancing at you, waiting for you to speak."]],
  [["Chuyện cũ bắt đầu bị lôi ra. Giờ không ai muốn là người xin lỗi trước.", "Old grudges are coming out. Now neither wants to be the first to apologize."]],
  [["Một câu của bạn có thể cứu hoặc chấm dứt tình bạn này.", "One word from you could save this friendship — or end it."]],
];
const NUDGES: Record<Reaction, Pair> = {
  tears: ["Dỗ dành — hay nói thật?", "Comfort them — or tell the truth?"],
  shock: ["Phá vỡ im lặng đi.", "Break the silence."],
  pleading: ["Tha thứ — hay chưa?", "Forgive — or not yet?"],
  anger: ["Hạ nhiệt — hay đổ thêm dầu?", "Cool it down — or add fuel?"],
  sarcasm: ["Đáp trả — hay xuống nước?", "Clap back — or back down?"],
  defensive: ["Vạch trần lời đó?", "Call out that excuse?"],
  question: ["Trả lời thẳng đi.", "Give a straight answer."],
  cold: ["Níu giữ — hay để đi?", "Hold on — or let go?"],
};
const WATCH_NUDGES: Record<Reaction, Pair> = {
  tears: ["An ủi ai trước?", "Who do you comfort first?"], shock: ["Hỏi chuyện gì đã xảy ra?", "Ask what really happened?"],
  pleading: ["Bênh ai đây?", "Whose side are you on?"], anger: ["Can ngăn — hay hóng tiếp?", "Step in — or keep watching?"],
  sarcasm: ["Ai đang nói thật?", "Who's telling the truth?"], defensive: ["Hỏi vặn lại?", "Press her on it?"],
  question: ["Bạn nghĩ sao?", "What do you think?"], cold: ["Kéo hai người lại?", "Pull them back together?"],
};
const ACT_TITLES: Pair[] = [["Bị lật tẩy", "Exposed"], ["Vết nứt", "The cracks"], ["Ghen tuông", "Rivals"], ["Điểm vỡ", "Breaking point"]];

const pick = <T,>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length] as T;
const PRONOUNS: Record<"f" | "m", Record<string, string>> = {
  f: { she: "she", She: "She", "she's": "she's", "She's": "She's", her: "her", herself: "herself" },
  m: { she: "he", She: "He", "she's": "he's", "She's": "He's", her: "his", herself: "himself" },
};
// "her" is object or possessive; for males, object positions read "him".
const MALE_OBJECT = /\b(keeping|for) \{her\}(?= from| too)/g;
function fill(text: string, n: string, o: string, male: boolean): string {
  const p = PRONOUNS[male ? "m" : "f"];
  return text.replace(MALE_OBJECT, male ? "$1 him" : "$1 her")
    .replace(/\{(she's|She's|she|She|herself|her)\}/g, (_, k: string) => p[k] ?? k)
    .replaceAll("{n}", n).replaceAll("{o}", o);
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

export function beatNarration(o: { seat: NarrSeat; lines: NarrLine[]; round: number; heat: number; lang: NarrLang; seed: number; scenarioId?: string; accused?: string; userMove?: string; genders?: Record<string, string> }): Narration | null {
  const last = o.lines.at(-1);
  if (!last) return null;
  const en = o.lang === "en";
  const L = en ? 1 : 0;
  const rank: Reaction[] = ["tears", "shock", "pleading", "anger", "sarcasm", "defensive", "question", "cold"];
  // Feature the most emotionally intense line of this exchange.
  const focus = [...o.lines].sort((a, b) => rank.indexOf(reactionFor(a)) - rank.indexOf(reactionFor(b)))[0] ?? last;
  const reaction = reactionFor(focus);
  const n = focus.speaker;
  const other = o.lines.find((line) => line.speaker && line.speaker !== n)?.speaker;
  const v = o.round + o.seed;
  const isMale = (name?: string) => /^(male|nam|m)$/i.test(o.genders?.[name ?? ""] ?? "");
  const scene = fill(pick(SCENES[reaction], v)[L], n, other ?? "", isMale(n));
  const aside = other ? fill(pick(ASIDES[reaction], v)[L], n, other, isMale(other)) : "";
  const act = Math.min(3, Math.floor(Math.max(0, o.round - 1) / 2) + (o.heat >= 85 ? 1 : 0));
  const acts = o.seat === "me" ? ACTS_ME : ACTS_WATCH;
  const proof = o.lines.find((line) => line.evidence)?.evidence;
  const evidence = proof ? proofNames[proof.kind] : undefined;
  const stake = evidence
    ? (en ? `The ${evidence[1]} is right there. ${stakes(o.scenarioId, o.seat, true)}` : `${evidence[0][0]?.toUpperCase()}${evidence[0].slice(1)} đang nằm ngay đó. ${stakes(o.scenarioId, o.seat, false)}`)
    : pick(acts[act] ?? acts[0] ?? [], v)[L];
  const admitted = o.seat === "me" && hasAdmission(o.userMove ?? "");
  const tail = admitted
    ? en ? "You've admitted it. Now they need to know whether trusting you again would only hurt them twice." : "Bạn đã thừa nhận. Giờ họ cần biết tin bạn lần nữa có khiến họ đau thêm không."
    : stake;
  const nudge = admitted ? (en ? "What will you do to repair this?" : "Bạn sẽ làm gì để sửa sai?") : (o.seat === "me" ? NUDGES : WATCH_NUDGES)[reaction][L];
  const chapter = Math.min(8, o.round + 1);
  return { title: `${en ? "Chapter" : "Chương"} ${chapter} · ${pick(ACT_TITLES, act)[L]}`, text: [scene, aside, tail].filter(Boolean).join(" "), nudge };
}

export function suspicionMood(v: number): "calm" | "sweaty" | "busted" {
  return v >= 70 ? "busted" : v >= 45 ? "sweaty" : "calm";
}
export function watchUrl(origin: string, roomId: string) { return `${origin}/watch/${roomId}`; }
