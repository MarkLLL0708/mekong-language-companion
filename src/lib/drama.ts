import { PAYWALL_OFF } from "./test-mode";
// Drama Room engine (AgentVerse-style director): pure logic, shared by UI, server and tests.
export type DramaRole = "girlfriend" | "detective";
export type DramaLine = { speaker: string; text: string; emoji?: string };
export type CastMember = { slug: string; name: string; gender: string; personality: string; city: string };

export const MIN_CAST = 2;
export const MAX_CAST = 5;
export const CRASH_HEAT = 70;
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

/** A hidden crasher bursts in once per room: guaranteed at high heat, otherwise a random surprise from round 2 on (by round 4 at the latest). */
export function shouldCrash(heat: number, crashed: boolean, hasCrasher: boolean, round = 0, rand: () => number = Math.random) {
  if (!hasCrasher || crashed) return false;
  if (heat >= CRASH_HEAT || round >= 4) return true;
  return round >= 2 && rand() < 0.45;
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
    { id: "teamup", emoji: "👯", vi: "Về phe kẻ phá đám", en: "Team up with the crasher" },
  ],
  detective: [
    { id: "clown", emoji: "🤡", vi: "Phong danh hiệu Clown", en: "Crown the clown" },
    { id: "liar", emoji: "🚩", vi: "Lật mặt kẻ nói dối", en: "Expose the liar" },
    { id: "dumpall", emoji: "💅", vi: "Block cả nhóm", en: "Block the whole group" },
  ],
} as const;

/** Pick a crasher outside the cast, preferring the opposite gender of the first contender to make it messy. */
export function pickCrasher(all: CastMember[], cast: CastMember[], rand: () => number = Math.random): CastMember | null {
  const ids = new Set(cast.map((c) => c.slug));
  const pool = all.filter((p) => !ids.has(p.slug));
  if (!pool.length) return null;
  const lead = cast[0]?.gender;
  const opposite = pool.filter((p) => p.gender && p.gender !== lead);
  const list = opposite.length ? opposite : pool;
  return list[Math.floor(rand() * list.length)] ?? null;
}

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
  { id: "mom", emoji: "📞", vi: "Gọi mẹ nó", en: "Call their mom", heat: 16,
    prompt: "Mẹ của người bị nhắm tới gọi điện mắng vốn giữa nhóm chat" },
  { id: "bank", emoji: "💳", vi: "Lộ sao kê", en: "Leak the bank statement", heat: 18,
    prompt: "Sao kê ngân hàng bị lộ: ai thật sự trả tiền buổi hẹn đang khoe" },
  { id: "uno", emoji: "🔄", vi: "Reverse Uno", en: "Reverse Uno", heat: 14,
    prompt: "Lời buộc tội bị lật ngược lại chính người tố cáo" },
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
/** "them" = the user's partner got caught; "me" = the user got caught two-timing/lying. */
/** "watch" = bystander: companions fight each other and drag the user in as the mutual friend. */
export type HotSeat = "them" | "me" | "watch";
export type DatingPref = "female" | "male";
export type Scenario = { id: string; emoji: string; title: [string, string]; setup: [string, string] };

export const SCENARIOS: Record<HotSeat, Scenario[]> = {
  me: [
    { id: "double-dinner", emoji: "🍷", title: ["Hẹn hai người một tối", "The double-booked dinner"], setup: ["Bạn nói với người yêu là đi tiếp khách, nhưng người kia đăng story bạn rót rượu cho họ ở nhà hàng Pháp lúc 9 giờ tối, còn gắn vị trí.", "You told your partner you had a client dinner, but your other date posted a story of you pouring them wine at a French restaurant at 9 PM — location tagged."] },
    { id: "asleep", emoji: "😴", title: ["“Em ngủ rồi” nhưng đang online", "“Going to sleep” but online"], setup: ["10 giờ 30 bạn nhắn “ngủ đây, pin 1%”, nhưng 2 giờ sáng bạn bị thấy online Instagram và hồ sơ app hẹn hò vừa cập nhật vị trí.", "At 10:30 PM you texted “sleeping now, phone at 1%”, but at 2 AM you were active on Instagram and your dating-app profile just updated its distance."] },
    { id: "wrong-name", emoji: "🗣️", title: ["Gọi nhầm tên", "Called them the wrong name"], setup: ["Trong một voice note ngọt ngào lúc 1 giờ sáng, bạn gọi người yêu bằng tên của người kia.", "In a sweet 1 AM voice note you called your partner by your other lover's name."] },
    { id: "same-flowers", emoji: "💐", title: ["Hai bó hoa giống hệt", "Identical flower deliveries"], setup: ["Ngày lễ, bạn đặt hai bó hoa y hệt cùng một tiệm, cùng một tấm thiệp. Cả hai người đều đăng lên và nhận ra.", "On a holiday you ordered the same bouquet from the same shop with the same card. Both of them posted it and noticed."] },
    { id: "second-phone", emoji: "📱", title: ["Điện thoại thứ hai", "The second phone"], setup: ["Lúc bạn đi tắm, người yêu nghe một chiếc điện thoại rung trong túi gym, tên lưu “Bảo hiểm xe 🚘” nhắn: “Nhớ môi anh/em quá”.", "While you showered, your partner heard a phone buzzing in your gym bag — a contact saved as “Car Insurance 🚘” texting “Miss your lips already”."] },
    { id: "business-trip", emoji: "✈️", title: ["“Đi công tác” cuối tuần", "The weekend “business trip”"], setup: ["Bạn nói đi team-building ở Đà Nẵng, nhưng người yêu gặp người kia ở cổng sân bay, cầm vé đi cùng chuyến với bạn.", "You said you had a team-building trip in Da Nang, but your partner ran into your other lover at the airport gate holding a ticket for your flight."] },
    { id: "camera-roll", emoji: "🖼️", title: ["Lộ ảnh trong cuộn camera", "The camera-roll slip"], setup: ["Bạn gửi ảnh chụp màn hình một meme nhưng quên cắt phần cuộn ảnh, lộ selfie của một người khác.", "You sent a meme screenshot but forgot to crop the camera roll, showing someone else's selfie."] },
    { id: "grab-receipt", emoji: "🛵", title: ["Hóa đơn Grab 3 giờ sáng", "The 3 AM Grab receipt"], setup: ["Tài khoản Grab dùng chung cho thấy bạn được thả ở một chung cư lạ lúc 3 giờ 40 sáng và tới trưa mới rời đi.", "Your shared Grab account shows you were dropped at an unknown apartment at 3:40 AM and didn't leave until noon."] },
    { id: "same-cafe", emoji: "☕", title: ["Hai người, một quán cà phê", "Two dates, one café"], setup: ["Bạn hẹn người này 2 giờ và người kia 3 giờ 30 ở cùng một quán, nhưng người đầu tới trễ và cả hai tới bàn cùng lúc.", "You booked one date at 2 PM and the other at 3:30 PM at the same café — the first ran late and both arrived at your table at once."] },
    { id: "burner", emoji: "🕶️", title: ["Tài khoản clone thả tim", "The burner account"], setup: ["Bạn nói “ít dùng mạng xã hội”, nhưng tài khoản clone 0 bài đăng của bạn bị bắt gặp thả thính dưới ảnh nhiều người.", "You claim you “barely use social media”, but your 0-post burner account was caught leaving flirty comments on lots of photos."] },
  ],
  watch: [
    { id: "stolen-crush", emoji: "🐍", title: ["Cướp crush của bạn thân", "Stole the best friend's crush"], setup: ["Hai đứa bạn thân trong nhóm phát hiện cùng hẹn hò một người. Một đứa bảo đứa kia “cướp trắng trợn”, và cả hai đòi bạn đứng về phe mình.", "Two best friends in your group chat found out they're dating the same person. One says the other stole them — and both demand you pick a side."] },
    { id: "leaked-screenshot", emoji: "📸", title: ["Ai leak ảnh chụp màn hình?", "Who leaked the screenshot?"], setup: ["Ảnh chụp tin nhắn nói xấu bị lộ ra ngoài. Hai người đổ lỗi cho nhau, và bạn là người duy nhất đã thấy cả hai đoạn chat.", "A screenshot of private trash talk got leaked. Two of them blame each other — and you're the only one who saw both chats."] },
    { id: "wedding-plus-one", emoji: "💒", title: ["Dẫn người yêu cũ đi đám cưới", "Brought the ex to the wedding"], setup: ["Một người dẫn người yêu cũ của người kia đi đám cưới bạn chung. Cả bàn tiệc chết lặng, và giờ họ cãi nhau trong nhóm chat.", "One of them brought the other's ex to a mutual friend's wedding. The whole table froze — now they're fighting in the group chat."] },
    { id: "money-owed", emoji: "💸", title: ["Nợ tiền chuyến Đà Lạt", "The unpaid Da Lat trip"], setup: ["Sau chuyến Đà Lạt, một người chưa trả tiền phòng 3 tháng nhưng vừa đăng ảnh túi hiệu mới.", "After the Da Lat trip, one of them hasn't paid their share in 3 months — but just posted a brand-new designer bag."] },
    { id: "secret-group", emoji: "🤫", title: ["Nhóm chat bí mật thiếu một người", "The secret group chat"], setup: ["Một người phát hiện có nhóm chat bí mật không có mình, và người tạo nhóm đang ngồi ngay đây.", "One of them discovered a secret group chat without them — and the person who made it is right here."] },
    { id: "birthday-snub", emoji: "🎉", title: ["Không được mời sinh nhật", "Left off the birthday list"], setup: ["Một người tổ chức sinh nhật hoành tráng mà không mời người kia, rồi đăng story tag cả nhóm, trừ đúng một người.", "One threw a huge birthday party without inviting the other, then posted a story tagging everyone — except them."] },
  ],
  them: [
    { id: "birthday", emoji: "🎂", title: ["Quên sinh nhật bạn", "Forgot your birthday"], setup: ["Người yêu bỏ lỡ bữa tối sinh nhật bạn và nói điện thoại hết pin, kẹt ở công ty tới nửa đêm.", "Your partner missed your birthday dinner and claims their phone died and they were stuck at work until midnight."] },
    { id: "cousin", emoji: "👪", title: ["“Chỉ là em họ thôi”", "“Just my cousin”"], setup: ["Bạn thấy tin nhắn tình cảm lúc 3 giờ sáng. Người yêu nói đó chỉ là em họ ở Huế.", "You saw a romantic 3 AM text. Your partner says it's just a cousin from Hue."] },
    { id: "grab-driver", emoji: "🛵", title: ["Thông báo từ “Tài xế Grab”", "The “Grab Driver” text"], setup: ["Một liên hệ tên “Tài xế Grab” nhắn tim lên màn hình khóa. Người yêu nói chỉ là shipper giao phở.", "A contact saved as “Grab Driver” sent a heart to their lock screen. Your partner says it was just the phở delivery."] },
    { id: "lipstick", emoji: "💄", title: ["Vết son trên cổ áo", "Lipstick on the collar"], setup: ["Có vết son và mùi nước hoa lạ trên áo. Người yêu nói là mẹ ôm tạm biệt.", "There's lipstick and a strange perfume on their shirt. Your partner says their mom hugged them goodbye."] },
    { id: "overtime", emoji: "💼", title: ["“Tăng ca ở công ty”", "“Working overtime”"], setup: ["Người yêu nói bị sếp dí làm báo cáo cả đêm, không thể nghe máy.", "Your partner says the boss dumped a report on them and they couldn't pick up all night."] },
    { id: "dating-app", emoji: "📲", title: ["Vẫn còn trên app hẹn hò", "Still on the dating app"], setup: ["Bạn bè thấy hồ sơ hẹn hò của người yêu bạn. Họ nói đã xóa app từ lâu, chắc lỗi.", "A friend found your partner's dating profile. They say they deleted the app ages ago, must be a bug."] },
    { id: "ex", emoji: "💔", title: ["Gặp lại người yêu cũ", "The secret ex hangout"], setup: ["Người yêu bị thấy đi với người cũ. Họ nói chỉ tình cờ gặp 5 phút để trả chìa khóa.", "Your partner was seen with their ex. They say it was a 5-minute run-in to return old keys."] },
    { id: "close-friends", emoji: "📸", title: ["Story Close Friends giấu bạn", "The hidden Close Friends story"], setup: ["Người yêu đăng story Close Friends mà không cho bạn xem. Họ nói không biết tính năng đó hoạt động sao.", "Your partner posted a Close Friends story hidden from you. They say they don't even know how that feature works."] },
    { id: "flight", emoji: "🎫", title: ["Vé máy bay bí ẩn", "The mystery flight ticket"], setup: ["Người yêu đi Đà Lạt cuối tuần, nói là về thăm bà ngoại bệnh.", "Your partner flew to Da Lat for the weekend, saying they were visiting a sick grandma."] },
    { id: "money", emoji: "💸", title: ["Mượn tiền “khẩn cấp”", "The “emergency” loan"], setup: ["Người yêu mượn tiền bạn vì xe hư máy. Hôm sau có người thấy họ mua túi hiệu tặng ai đó.", "Your partner borrowed money from you because their motorbike broke. The next day someone saw them buying a designer bag for someone."] },
  ],
};

/** The physical receipt each scenario opens with, pinned to the top of the chat. */
export type ProofItem = { name: [string, string]; price: number };
export type ScenarioProof = { kind: EvidenceKind; time: string; caption: [string, string]; venue?: string; items?: ProofItem[] };
export const SCENARIO_PROOF: Record<string, ScenarioProof> = {
  "double-dinner": { kind: "bill", time: "21:04", venue: "Le Jardin Bistro · Quận 3", caption: ["Bàn đôi, nến, 2 ly vang", "Table for two, candles, two glasses of wine"], items: [{ name: ["Bò Wellington (2)", "Beef Wellington (2)"], price: 1180000 }, { name: ["Vang đỏ Bordeaux", "Bordeaux red"], price: 950000 }, { name: ["Set nến lãng mạn", "Candlelight set"], price: 150000 }] },
  "asleep": { kind: "story", time: "02:07", caption: ["Đang ở Lửa Rooftop, nhạc xập xình 🍸", "At Lửa Rooftop, music blasting 🍸"] },
  "wrong-name": { kind: "voice", time: "01:12", caption: ["Ngủ ngon nha… Vy 💕", "Good night… Vy 💕"] },
  "same-flowers": { kind: "bill", time: "08:15", venue: "Hoa Xinh Florist · Quận 1", caption: ["Hai bó hồng giống hệt, hai địa chỉ", "Two identical bouquets, two addresses"], items: [{ name: ["Bó hồng đỏ 20 bông", "20 red roses"], price: 650000 }, { name: ["Bó hồng đỏ 20 bông", "20 red roses"], price: 650000 }, { name: ["Thiệp “Chỉ có em”", "Card “Only you”"], price: 30000 }] },
  "second-phone": { kind: "voice", time: "19:40", caption: ["Nhớ môi anh/em quá…", "Miss your lips already…"] },
  "business-trip": { kind: "bank", time: "06:55", venue: "VIETJET AIR", caption: ["2 vé SGN → DAD, cùng một mã đặt chỗ", "2 tickets SGN → DAD, one booking code"], items: [{ name: ["Vé khứ hồi × 2", "Return ticket × 2"], price: 3480000 }] },
  "camera-roll": { kind: "story", time: "23:30", caption: ["Selfie hai người trên giường…", "A selfie of two people in bed…"] },
  "grab-receipt": { kind: "grab", time: "03:40", venue: "Chung cư Sunrise City · Quận 7", caption: ["Thả ở Sunrise City, Q7", "Dropped at Sunrise City, D7"], items: [{ name: ["GrabBike Premium", "GrabBike Premium"], price: 86000 }] },
  "same-cafe": { kind: "bill", time: "15:32", venue: "The Workshop Coffee · Quận 1", caption: ["Hai hóa đơn, cùng một bàn", "Two bills, same table"], items: [{ name: ["Bạc xỉu (14:02)", "Bac xiu (2:02 PM)"], price: 65000 }, { name: ["Matcha latte (14:02)", "Matcha latte (2:02 PM)"], price: 75000 }, { name: ["Bạc xỉu (15:31)", "Bac xiu (3:31 PM)"], price: 65000 }, { name: ["Trà đào (15:31)", "Peach tea (3:31 PM)"], price: 70000 }] },
  "burner": { kind: "story", time: "00:45", caption: ["@x_nobody_x: “xinh quá, rảnh không? 😏”", "@x_nobody_x: “gorgeous, free tonight? 😏”"] },
  "birthday": { kind: "bank", time: "21:36", venue: "PIZZA 4P'S BEN THANH", caption: ["Quẹt thẻ lúc “đang kẹt ở công ty”", "Card charged while “stuck at work”"], items: [{ name: ["Bữa tối 2 người", "Dinner for two"], price: 1240000 }] },
  "cousin": { kind: "voice", time: "03:02", caption: ["Bé ơi ngủ chưa, nhớ bé quá…", "Babe, still up? I miss you so much…"] },
  "grab-driver": { kind: "grab", time: "22:18", venue: "Khách sạn Liberty · Quận 1", caption: ["Đặt xe đi khách sạn, 2 hành khách", "Ride to a hotel, 2 passengers"], items: [{ name: ["GrabCar 4 chỗ", "GrabCar 4-seat"], price: 124000 }] },
  "lipstick": { kind: "bank", time: "17:20", venue: "SEPHORA VINCOM", caption: ["Son Dior 999 + nước hoa — không phải cho bạn", "Dior 999 lipstick + perfume — not for you"], items: [{ name: ["Dior Rouge 999", "Dior Rouge 999"], price: 1150000 }, { name: ["Nước hoa Miss Dior", "Miss Dior perfume"], price: 3400000 }] },
  "overtime": { kind: "location", time: "23:50", caption: ["Bia Craft Thảo Điền — không phải công ty", "Craft beer bar, Thao Dien — not the office"] },
  "dating-app": { kind: "story", time: "20:10", caption: ["Hồ sơ hẹn hò: “Độc thân, tìm người nghiêm túc” — hoạt động 5 phút trước", "Dating profile: “Single, looking for something real” — active 5 min ago"] },
  "ex": { kind: "bill", time: "16:47", venue: "Cộng Cà Phê · Quận 1", caption: ["“5 phút” mà ngồi 2 tiếng", "“5 minutes” but they sat 2 hours"], items: [{ name: ["Cốt dừa cà phê × 2", "Coconut coffee × 2"], price: 118000 }, { name: ["Bánh tiramisu chia đôi", "Shared tiramisu"], price: 59000 }, { name: ["Gọi thêm lúc 16:40", "Re-order at 4:40 PM"], price: 59000 }] },
  "close-friends": { kind: "story", time: "22:05", caption: ["Hai bàn tay nắm nhau dưới ánh nến 🕯️", "Two hands held under candlelight 🕯️"] },
  "flight": { kind: "bank", time: "05:40", venue: "BAMBOO AIRWAYS", caption: ["2 vé SGN → DLI + 1 phòng khách sạn đôi", "2 tickets SGN → DLI + a double hotel room"], items: [{ name: ["Vé máy bay × 2", "Flight × 2"], price: 2980000 }, { name: ["Phòng đôi Ana Mandara", "Double room, Ana Mandara"], price: 4200000 }] },
  "money": { kind: "bank", time: "14:12", venue: "CHARLES & KEITH", caption: ["Túi xách tặng ai đó, đúng số tiền bạn cho mượn", "A gift bag — the exact amount you lent"], items: [{ name: ["Túi xách da", "Leather handbag"], price: 2500000 }] },
};

/** Characters the user can date in this room. */
export function castPool<T extends { gender: string }>(people: T[], pref: DatingPref) {
  return people.filter((p) => p.gender === pref);
}
/** "them": 1 accused partner (+1 optional rival). "me": 2–3 lovers who found out about each other. */
export function castLimits(seat: HotSeat) { return seat === "me" || seat === "watch" ? { min: 2, max: 3 } : { min: 1, max: 2 }; }

export const SEAT_ENDINGS: Record<HotSeat, { id: string; emoji: string; vi: string; en: string }[]> = {
  them: [
    { id: "dump", emoji: "💔", vi: "Dọn đồ đi. Chia tay.", en: "Pack your bags. We're done." },
    { id: "forgive", emoji: "😈", vi: "Tha, nhưng nộp điện thoại + bao 1 bữa 5 sao", en: "Forgiven — but I get your phone and a 5-star dinner" },
    { id: "switch", emoji: "🔄", vi: "Thật ra… mình thích kẻ phá đám hơn", en: "Actually… I like the crasher better" },
  ],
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
  them: [
    { id: "explain", emoji: "😤", vi: "Thôi xạo đi. Thật ra ở đâu?", en: "Cut the nonsense. Where were you really?" },
    { id: "receipts", emoji: "📱", vi: "Đưa điện thoại đây", en: "Hand me your phone" },
    { id: "redflag", emoji: "🚩", vi: "Nhìn nhịp tim của anh/em kìa", en: "Look at your heart rate right now" },
    { id: "side", emoji: "🫣", vi: "Người đó là ai?", en: "Who is that person?" },
    { id: "twist", emoji: "🌀", vi: "Mình biết hết rồi đó", en: "I already know everything" },
  ],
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
