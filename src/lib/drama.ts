import { PAYWALL_OFF } from "./test-mode";
// Drama Room engine (AgentVerse-style director): pure logic, shared by UI, server and tests.
export type DramaRole = "girlfriend" | "detective";
export type DramaLine = { speaker: string; text: string; emoji?: string };
export type CastMember = { slug: string; name: string; gender: string; personality: string; city: string };

export const MIN_CAST = 2;
export const MAX_CAST = 5;
export const MAX_ROUNDS = 8;

export const PRESET_TOPICS = [
  { id: "date", vi: "Ai xứng đáng đưa em đi chơi tối nay — và ai bị đá ngay tại chỗ?", en: "Who earns the right to take YOU out tonight — and who gets dumped on the spot?" },
  { id: "phone", vi: "Ai đang giấu em một chiếc điện thoại thứ hai đầy app hẹn hò?", en: "Which one is hiding a second phone full of dating apps from YOU?" },
  { id: "real", vi: "Ai chỉ thả thính em cho vui, ai mới thật lòng?", en: "Who's just love-bombing YOU for fun, and who actually has real feelings?" },
  { id: "birthday", vi: "Ai đã quên sinh nhật em mà còn chối?", en: "Who forgot YOUR birthday and is still denying it?" },
] as const;

export const PRESET_RUMORS = [
  { id: "gfs", vi: "Nói em là duy nhất, nhưng nghe đồn đang thả thính 3 cô khác sau lưng em 👀", en: "He swears YOU are the only one, but rumor says he's texting 3 other girls behind your back 👀" },
  { id: "ex", vi: "Hứa chỉ có em, nhưng hôm qua bị bắt gặp đi với người yêu cũ", en: "Promised YOU he's all yours, but was spotted with his ex yesterday" },
  { id: "car", vi: "Khoe sẽ đón em bằng xe sang, nhưng xe thuê và thẻ vừa bị từ chối", en: "Promised to pick YOU up in a luxury car — it's rented and his card just bounced" },
  { id: "copy", vi: "Đoạn tin nhắn ngọt ngào gửi em được copy y chang gửi người khác", en: "The sweet paragraph he sent YOU was copy-pasted to someone else" },
] as const;

export const ACTION_CARDS = [
  { id: "explain", emoji: "😤", vi: "Giải thích ngay!", en: "Explain yourself!", heat: 12 },
  { id: "receipts", emoji: "🧾", vi: "Đưa bằng chứng ra", en: "Show the receipts", heat: 18 },
  { id: "redflag", emoji: "🚩", vi: "Red flag!", en: "Red flag!", heat: 10 },
  { id: "side", emoji: "🫣", vi: "Em đứng về phía…", en: "I'm siding with…", heat: 15 },
  { id: "twist", emoji: "🌀", vi: "Tung tin đồn mới", en: "Drop a new rumor", heat: 20 },
] as const;
export type ActionId = (typeof ACTION_CARDS)[number]["id"];

export const REACTIONS = ["🔥", "🚩", "☕", "🤡", "😱", "💅"] as const;

/** Heat after a round: action weight + base escalation, capped 0..100. */
export function nextHeat(heat: number, actionId?: ActionId | null, typed = false) {
  const card = ACTION_CARDS.find((a) => a.id === actionId);
  const bump = (card?.heat ?? 0) + (typed ? 8 : 0) + 6;
  return Math.max(0, Math.min(100, heat + bump));
}

/** Director picks who speaks next: the accused/called-out first, then the hottest rival; never strict round-robin. */
export function pickSpeakers(cast: string[], lastSpeakers: string[], target?: string | null, rand: () => number = Math.random) {
  if (!cast.length) return [];
  const fresh = cast.filter((c) => !lastSpeakers.includes(c));
  // Sometimes the last speaker double-texts or cuts back in, so turns never feel round-robin.
  const pool = rand() < 0.3 ? cast : fresh.length ? fresh : cast;
  const first = target && cast.includes(target) ? target : pool[Math.floor(rand() * pool.length)] ?? cast[0]!;
  const others = cast.filter((c) => c !== first);
  const count = Math.min(others.length, Math.floor(rand() * (cast.length >= 4 ? 3 : 2)) + (rand() < 0.5 ? 1 : 0));
  const shuffled = [...others].sort(() => rand() - 0.5);
  return [first, ...shuffled.slice(0, count)];
}

export function isFinale(round: number, heat: number) {
  return round >= MAX_ROUNDS || heat >= 100;
}

export const ENDINGS = {
  girlfriend: [
    { id: "pick", emoji: "💘", vi: "Chọn người thắng", en: "Pick a winner" },
    { id: "dumpall", emoji: "💅", vi: "Đá hết, đăng story rồi đi", en: "Dump them all & post it" },
    { id: "truth", emoji: "🧾", vi: "Nói hết sự thật rồi quyết định", en: "Tell me the whole truth before I decide" },
  ],
  detective: [
    { id: "clown", emoji: "🤡", vi: "Phong danh hiệu Clown", en: "Crown the clown" },
    { id: "liar", emoji: "🚩", vi: "Lật mặt kẻ nói dối", en: "Expose the liar" },
    { id: "dumpall", emoji: "💅", vi: "Block cả nhóm", en: "Block the whole group" },
  ],
} as const;

export function redFlagScore(heat: number, crashed: boolean) {
  return Math.min(10, Math.round((heat / 10 + (crashed ? 1.5 : 0)) * 10) / 10);
}

/** Parse "Name: text" lines from the model into speaker lines limited to known names. */
export function parseLines(raw: string, names: string[]): DramaLine[] {
  const out: DramaLine[] = [];
  for (const line of raw.split(/\n+/)) {
    const m = line.replace(/[*#`]/g, "").match(/^\s*([^:：]{1,30})[:：]\s*(.+)$/);
    if (!m) continue;
    const who = names.find((n) => n.toLowerCase() === m[1]!.trim().toLowerCase());
    if (who && m[2]!.trim()) out.push({ speaker: who, text: m[2]!.trim().slice(0, 280) });
  }
  return out.slice(0, 5);
}

// ---- Paywall + 2026 game layer ----
export const FREE_LINE_LIMIT = 10;
export const ROOM_UNLOCK_CREDITS = 50; // 50 xu = 50,000đ, unlocks one room fully
export type RoomAccess = "free" | "locked" | "pass" | "paid";
export type EvidenceKind = "grab" | "story" | "voice" | "location" | "bill" | "bank";
export type RichLine = DramaLine & { bpm: number; lying: boolean; evidence?: { kind: EvidenceKind; caption: string } | undefined };

export const CHAOS_CARDS = [
  { id: "mom", emoji: "🤐", vi: "Hết đường né", en: "No more dodging", heat: 16,
    prompt: "Ask the unresolved question in this scene directly. After an admission, ask about consequences instead. No outside caller or new incident." },
  { id: "bank", emoji: "🧾", vi: "Soi bằng chứng", en: "Recheck the proof", heat: 18,
    prompt: "Re-examine the pinned proof, without inventing a bank statement, payment, or new evidence." },
  { id: "uno", emoji: "🔄", vi: "Đổi góc nhìn", en: "Another perspective", heat: 14,
    prompt: "Let the other selected avatar explain how the SAME established incident affected them. Do not reverse the guilty person's identity." },
] as const;
export type ChaosId = (typeof CHAOS_CARDS)[number]["id"];

/** A free/locked room can show at most FREE_LINE_LIMIT character lines and never takes user moves. */
export function canAct(access: RoomAccess, unlocked: boolean) { return PAYWALL_OFF || unlocked || access === "pass" || access === "paid"; }
export function freeLinesLeft(shown: number) { return Math.max(0, FREE_LINE_LIMIT - shown); }

/** Read "[bpm=140][lie][grab: caption]" tags the director prepends to a line. */
export function parseRich(line: DramaLine): RichLine {
  let text = line.text; let bpm = 0; let lying = false; let evidence: RichLine["evidence"];
  // Strip every [tag] anywhere in the line so no bracket ever leaks into spoken dialogue.
  text = text.replace(/\[([^\]]{1,400})\]?/g, (_m, raw: string) => {
    const tag = raw.trim();
    const b = tag.match(/^bpm\s*=\s*(\d{2,3})$/i);
    const e = tag.match(/^(grab|story|voice|location|bill|bank)\s*:\s*(.+)$/is);
    if (b) bpm = Math.min(190, Math.max(55, Number(b[1])));
    else if (/^(lie|xạo|lying)$/i.test(tag)) lying = true;
    else if (e && !evidence) evidence = { kind: e[1]!.toLowerCase() as EvidenceKind, caption: e[2]!.replace(/^["“]|["”]$/g, "").trim().slice(0, 140) };
    return " ";
  }).replace(/\s{2,}/g, " ").trim();
  if (!bpm) bpm = lying ? 145 : 78;
  return { speaker: line.speaker, text: text || (evidence ? "👇" : line.text), bpm, lying, evidence };
}

/** The live crowd poll shows once, after the third round. */
export function shouldPoll(round: number, polled: boolean) { return !polled && round >= 3; }

// ---- Hot Seat structure: the user is always the main character ----
/** "me" = the user got caught two-timing/lying. */
/** "watch" = bystander: companions fight each other and drag the user in as the mutual friend. */
export type HotSeat = "me" | "watch";
export type DatingPref = "female" | "male";
export type Scenario = { id: string; emoji: string; title: [string, string]; setup: [string, string] };

export const SCENARIOS: Record<HotSeat, Scenario[]> = {
  me: [
    { id: "double-dinner", emoji: "🍷", title: ["Hẹn hai người một tối", "The double-booked dinner"], setup: ["Bạn nói với người yêu là đi tiếp khách, nhưng người kia đăng story bạn rót rượu cho họ ở nhà hàng Pháp lúc 9 giờ tối, còn gắn vị trí.", "You told your partner you had a client dinner, but your other date posted a story of you pouring them wine at a French restaurant at 9 PM — location tagged."] },
    { id: "asleep", emoji: "😴", title: ["“Em ngủ rồi” nhưng đang online", "“Going to sleep” but online"], setup: ["Bạn nói với một người yêu là đi ngủ, rồi đi bar cùng người kia. Story đi chơi khuya của hai người làm lời nói dối bị lộ.", "You told one lover you were going to sleep, then went to a bar with the other. A late-night story of you together exposed the lie."] },
    { id: "wrong-name", emoji: "🗣️", title: ["Gọi nhầm tên", "Called them the wrong name"], setup: ["Trong một voice note ngọt ngào lúc 1 giờ sáng, bạn gọi người yêu bằng tên của người kia.", "In a sweet 1 AM voice note you called your partner by your other lover's name."] },
    { id: "same-flowers", emoji: "💐", title: ["Hai bó hoa giống hệt", "Identical flower deliveries"], setup: ["Ngày lễ, bạn đặt hai bó hoa y hệt cùng một tiệm, cùng một tấm thiệp. Cả hai người đều đăng lên và nhận ra.", "On a holiday you ordered the same bouquet from the same shop with the same card. Both of them posted it and noticed."] },
    { id: "second-phone", emoji: "📱", title: ["Điện thoại thứ hai", "The second phone"], setup: ["Lúc bạn đi tắm, người yêu nghe một chiếc điện thoại rung trong túi gym, tên lưu “Bảo hiểm xe 🚘” nhắn: “Nhớ môi anh/em quá”.", "While you showered, your partner heard a phone buzzing in your gym bag — a contact saved as “Car Insurance 🚘” texting “Miss your lips already”."] },
    { id: "business-trip", emoji: "✈️", title: ["“Đi công tác” cuối tuần", "The weekend “business trip”"], setup: ["Bạn nói đi team-building ở Đà Nẵng, nhưng người yêu gặp người kia ở cổng sân bay, cầm vé đi cùng chuyến với bạn.", "You said you had a team-building trip in Da Nang, but your partner ran into your other lover at the airport gate holding a ticket for your flight."] },
    { id: "camera-roll", emoji: "🖼️", title: ["Lộ ảnh trong cuộn camera", "The camera-roll slip"], setup: ["Bạn gửi screenshot meme cho một người yêu, nhưng cuộn ảnh lộ selfie bạn cùng người kia.", "You sent one lover a meme screenshot, but the visible camera roll exposed a selfie of you with the other."] },
    { id: "grab-receipt", emoji: "🛵", title: ["Hóa đơn Grab 3 giờ sáng", "The 3 AM Grab receipt"], setup: ["Tài khoản Grab dùng chung cho thấy bạn được thả ở một chung cư lạ lúc 3 giờ 40 sáng và tới trưa mới rời đi.", "Your shared Grab account shows you were dropped at an unknown apartment at 3:40 AM and didn't leave until noon."] },
    { id: "same-cafe", emoji: "☕", title: ["Hai người, một quán cà phê", "Two dates, one café"], setup: ["Bạn hẹn người này 2 giờ và người kia 3 giờ 30 ở cùng một quán, nhưng người đầu tới trễ và cả hai tới bàn cùng lúc.", "You booked one date at 2 PM and the other at 3:30 PM at the same café — the first ran late and both arrived at your table at once."] },
    { id: "burner", emoji: "🕶️", title: ["Tài khoản clone thả tim", "The burner account"], setup: ["Bạn nói với một người yêu là ít dùng mạng, nhưng họ phát hiện tài khoản phụ của bạn thả thính dưới ảnh người yêu kia.", "You told one lover you barely use social media, but they found your burner account flirting under the other lover's photos."] },
  ],
  watch: [
    { id: "stolen-crush", emoji: "🐍", title: ["Cướp crush của bạn thân", "Stole the best friend's crush"], setup: ["Hai đứa bạn thân trong nhóm phát hiện cùng hẹn hò một người. Một đứa bảo đứa kia “cướp trắng trợn”, và cả hai đòi bạn đứng về phe mình.", "Two best friends in your group chat found out they're dating the same person. One says the other stole them — and both demand you pick a side."] },
    { id: "leaked-screenshot", emoji: "📸", title: ["Ai leak ảnh chụp màn hình?", "Who leaked the screenshot?"], setup: ["Ảnh chụp tin nhắn nói xấu bị lộ ra ngoài. Hai người đổ lỗi cho nhau, và bạn là người duy nhất đã thấy cả hai đoạn chat.", "A screenshot of private trash talk got leaked. Two of them blame each other — and you're the only one who saw both chats."] },
    { id: "wedding-plus-one", emoji: "💒", title: ["Dẫn người yêu cũ đi đám cưới", "Brought the ex to the wedding"], setup: ["Một người dẫn người yêu cũ của người kia đi đám cưới bạn chung. Cả bàn tiệc chết lặng, và giờ họ cãi nhau trong nhóm chat.", "One of them brought the other's ex to a mutual friend's wedding. The whole table froze — now they're fighting in the group chat."] },
    { id: "money-owed", emoji: "💸", title: ["Nợ tiền chuyến Đà Lạt", "The unpaid Da Lat trip"], setup: ["Sau chuyến Đà Lạt, một người chưa trả tiền phòng 3 tháng nhưng vừa đăng ảnh túi hiệu mới.", "After the Da Lat trip, one of them hasn't paid their share in 3 months — but just posted a brand-new designer bag."] },
    { id: "secret-group", emoji: "🤫", title: ["Nhóm chat bí mật thiếu một người", "The secret group chat"], setup: ["Một người phát hiện có nhóm chat bí mật không có mình, và người tạo nhóm đang ngồi ngay đây.", "One of them discovered a secret group chat without them — and the person who made it is right here."] },
    { id: "birthday-snub", emoji: "🎉", title: ["Không được mời sinh nhật", "Left off the birthday list"], setup: ["Một người tổ chức sinh nhật hoành tráng mà không mời người kia, rồi đăng story tag cả nhóm, trừ đúng một người.", "One threw a huge birthday party without inviting the other, then posted a story tagging everyone — except them."] },
  ],
};

/** The physical receipt each scenario opens with, pinned to the top of the chat. */
export type ProofItem = { name: [string, string]; price: number };
export type ScenarioProof = { kind: EvidenceKind; time: string; caption: [string, string]; venue?: string; items?: ProofItem[]; format?: "chat" | "ticket" | "photo"; icon?: string; owner?: string };
export const SCENARIO_PROOF: Record<string, ScenarioProof> = {
  "double-dinner": { kind: "bill", time: "21:04", venue: "Le Jardin Bistro · Quận 3", caption: ["Bàn đôi, nến, 2 ly vang", "Table for two, candles, two glasses of wine"], items: [{ name: ["Bò Wellington (2)", "Beef Wellington (2)"], price: 1180000 }, { name: ["Vang đỏ Bordeaux", "Bordeaux red"], price: 950000 }, { name: ["Set nến lãng mạn", "Candlelight set"], price: 150000 }] },
  "asleep": { kind: "story", time: "02:07", venue: "Lửa Rooftop", caption: ["Story của {second}: bạn cùng {second} ở bar 🍸", "{second}'s story: you and {second} at the bar 🍸"] },
  "wrong-name": { kind: "voice", time: "01:12", caption: ["Ngủ ngon nha… {second} 💕", "Good night… {second} 💕"] },
  "same-flowers": { kind: "bill", time: "08:15", venue: "Hoa Xinh Florist · Quận 1", caption: ["Hai bó hồng giống hệt, hai địa chỉ", "Two identical bouquets, two addresses"], items: [{ name: ["Bó hồng đỏ 20 bông", "20 red roses"], price: 650000 }, { name: ["Bó hồng đỏ 20 bông", "20 red roses"], price: 650000 }, { name: ["Thiệp “Chỉ có em”", "Card “Only you”"], price: 30000 }] },
  "second-phone": { kind: "story", format: "chat", time: "19:40", venue: "Car Insurance 🚘", caption: ["{second}: Nhớ môi anh/em quá…", "{second}: Miss your lips already…"] },
  "business-trip": { kind: "story", format: "ticket", time: "06:55", venue: "SGN → DAD", caption: ["{second} cầm vé cùng chuyến bay với bạn", "{second} holds a ticket for your flight"] },
  "camera-roll": { kind: "story", format: "photo", icon: "🖼️", time: "23:30", caption: ["Cuộn ảnh trong screenshot meme: selfie bạn cùng {second}", "Camera roll in your meme screenshot: a selfie of you with {second}"] },
  "grab-receipt": { kind: "grab", time: "03:40", venue: "Chung cư Sunrise City · Quận 7", caption: ["Thả ở Sunrise City, Q7", "Dropped at Sunrise City, D7"], items: [{ name: ["GrabBike Premium", "GrabBike Premium"], price: 86000 }] },
  "same-cafe": { kind: "bill", time: "15:32", venue: "The Workshop Coffee · Quận 1", caption: ["Hai hóa đơn, cùng một bàn", "Two bills, same table"], items: [{ name: ["Bạc xỉu", "Bac xiu"], price: 65000 }, { name: ["Matcha latte", "Matcha latte"], price: 75000 }, { name: ["Bạc xỉu", "Bac xiu"], price: 65000 }, { name: ["Trà đào", "Peach tea"], price: 70000 }] },
  "burner": { kind: "story", icon: "💬", time: "00:45", caption: ["Tài khoản phụ của bạn dưới ảnh {second}: “xinh quá, rảnh không? 😏”", "Your burner account under {second}'s photo: “gorgeous, free tonight? 😏”"] },
  "stolen-crush": { kind: "story", format: "chat", time: "20:10", caption: ["{first} và {second} so tin nhắn: cùng hẹn hò một người", "{first} and {second} compare messages: both dating the same person"] },
  "leaked-screenshot": { kind: "story", format: "chat", time: "20:15", caption: ["Đoạn chat nói xấu riêng tư đã bị chuyển ra ngoài. Chưa rõ ai leak.", "Private trash talk was forwarded outside the chat. The leaker is unconfirmed."] },
  "wedding-plus-one": { kind: "story", format: "photo", icon: "💒", time: "18:30", caption: ["{second} dẫn người yêu cũ của {first} đến đám cưới", "{second} brought {first}'s ex to the wedding"] },
  "money-owed": { kind: "story", format: "chat", time: "09:20", caption: ["{first} nhắc {second}: tiền phòng chuyến Đà Lạt còn nợ ba tháng; story túi mới đã đăng", "{first} reminds {second}: Da Lat room share unpaid for three months; new bag story posted"] },
  "secret-group": { kind: "story", format: "chat", time: "21:05", caption: ["{second} tạo nhóm riêng. {first} không có trong danh sách thành viên.", "{second} created the private group. {first} is absent from its member list."] },
  "birthday-snub": { kind: "story", icon: "🎂", time: "22:10", caption: ["Story sinh nhật của {second} tag cả nhóm, không có {first}", "{second}'s birthday story tags the group, but not {first}"] },
};

/** Characters the user can date in this room. */
export function castPool<T extends { gender: string }>(people: T[], pref: DatingPref) {
  return people.filter((p) => p.gender === pref);
}
/** Both modes use exactly the two selected characters. */
export function castLimits(_seat: HotSeat) { return { min: 2, max: 2 }; }

export const SEAT_ENDINGS: Record<HotSeat, { id: string; emoji: string; vi: string; en: string }[]> = {
  watch: [
    { id: "sideA", emoji: "🤝", vi: "Mình đứng về phe người bị oan", en: "I'm siding with whoever got wronged" },
    { id: "makeup", emoji: "🫂", vi: "Ôm nhau làm hòa đi, cả hai", en: "Hug it out, both of you" },
    { id: "leave", emoji: "🚪", vi: "Mình rời nhóm, mệt quá", en: "I'm leaving this group chat" },
  ],
  me: [
    { id: "pickone", emoji: "💘", vi: "Chọn một người, xin lỗi người kia", en: "Choose one, apologise to the other" },
    { id: "beg", emoji: "🥺", vi: "Quỳ xin cả hai tha thứ", en: "Beg both of them for forgiveness" },
    { id: "ghost", emoji: "👻", vi: "Block cả nhóm và biến mất", en: "Block everyone and vanish" },
  ],
};

/** Quick replies for the user, mapped to existing action weights so heat logic stays the same. */
export const SEAT_MOVES: Record<HotSeat, { id: ActionId; emoji: string; vi: string; en: string }[]> = {
  watch: [
    { id: "explain", emoji: "🍿", vi: "Khoan, kể lại từ đầu coi", en: "Wait, start from the beginning" },
    { id: "receipts", emoji: "📱", vi: "Có bằng chứng không? Gửi đây", en: "Got proof? Send it" },
    { id: "side", emoji: "🫣", vi: "Thật ra mình đứng về phe…", en: "Honestly, I'm on the side of…" },
    { id: "redflag", emoji: "🚩", vi: "Cả hai đều có lỗi đó", en: "You're both wrong here" },
    { id: "twist", emoji: "🌀", vi: "Mình biết một bí mật…", en: "I know a secret…" },
  ],
  me: [
    { id: "explain", emoji: "💼", vi: "Đó chỉ là chuyện công việc!", en: "It was just work!" },
    { id: "twist", emoji: "🌀", vi: "Hai người hiểu lầm rồi", en: "You both got it all wrong" },
    { id: "receipts", emoji: "🙏", vi: "Thôi được, mình thú nhận…", en: "Fine… I'll confess" },
    { id: "side", emoji: "🫣", vi: "Thật ra mình chọn…", en: "Honestly, I choose…" },
    { id: "redflag", emoji: "🔄", vi: "Còn hai người thì sạch lắm à?", en: "And you two are so innocent?" },
  ],
};
