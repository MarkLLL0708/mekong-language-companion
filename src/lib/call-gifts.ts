// Pure gift + call-delivery presentation data. Prices live in the database
// gift_catalog (authoritative); the credit numbers here only label the tray.

export type GiftGender = "female" | "male";
export type GiftEffect = "steam" | "petals" | "kisses" | "sparkle" | "gold";
export type GiftCategory = "romantic" | "playful" | "special";

export type Gift = {
  id: string;
  gender: GiftGender;
  emoji: string;
  credits: number;
  effect: GiftEffect;
  category: GiftCategory;
  name: readonly [vi: string, en: string];
  /** Hidden stage direction sent to the live avatar; never shown or stored as user speech. */
  cue: string;
};


const SHARED: readonly Omit<Gift, "id" | "gender">[] = [
  { emoji: "👋", credits: 1, effect: "sparkle", category: "playful", name: ["Vẫy tay chào", "Wave hi"],
    cue: "Người ấy vừa vẫy tay chào bạn. Cười tươi, vẫy lại và chào thật dễ thương." },
  { emoji: "👊", credits: 5, effect: "sparkle", category: "playful", name: ["Cụng tay", "Fist bump"],
    cue: "Người ấy vừa cụng tay với bạn. Hào hứng cụng lại, nói một câu kiểu đồng đội tinh nghịch." },
  { emoji: "🫶", credits: 10, effect: "kisses", category: "playful", name: ["Xoa đầu", "Head pat"],
    cue: "Người ấy vừa xoa đầu bạn. Tan chảy, hơi ngại, làm nũng một chút." },
  { emoji: "🤞", credits: 15, effect: "sparkle", category: "romantic", name: ["Móc ngoéo", "Pinky promise"],
    cue: "Người ấy vừa móc ngoéo hứa với bạn. Nghiêm túc mà ấm áp, hỏi người ấy hứa điều gì." },
  { emoji: "🌙", credits: 20, effect: "sparkle", category: "romantic", name: ["Ôm trăng sao", "Moon & star hug"],
    cue: "Người ấy vừa gửi bạn cái ôm trăng sao. Giọng nhỏ lại, dịu dàng, ấm áp như buổi tối yên bình." },
  { emoji: "☀️", credits: 20, effect: "gold", category: "special", name: ["Nắng ấm", "Sunshine"],
    cue: "Người ấy vừa gửi bạn chút nắng ấm. Vui hẳn lên, cảm ơn vì làm ngày của bạn sáng hơn." },
  { emoji: "🍻", credits: 25, effect: "sparkle", category: "playful", name: ["Cụng ly", "Cheers"],
    cue: "Người ấy vừa cụng ly với bạn. Nâng ly hô “dô”, rủ ăn mừng chuyện gì đó cùng nhau." },
];
const SHARED_IDS = ["hi", "fistbump", "headpat", "pinky", "moon", "sun", "cheers"] as const;
const sharedFor = (gender: GiftGender): Gift[] => SHARED.map((g, i) => ({ ...g, id: `${gender[0]}_${SHARED_IDS[i]}`, gender }));

export const GIFTS: readonly Gift[] = [
  ...sharedFor("female"),
  ...sharedFor("male"),
  { id: "f_coffee", gender: "female", emoji: "☕", credits: 5, effect: "steam", category: "playful", name: ["Cà phê sữa đá", "Iced milk coffee"],
    cue: "Người ấy vừa tặng bạn một ly cà phê sữa đá. Cười tươi, giả vờ nhấp một ngụm và cảm ơn thật tự nhiên, đúng giọng của bạn." },
  { id: "f_roses", gender: "female", emoji: "🌹", credits: 15, effect: "petals", category: "romantic", name: ["Bó hoa hồng", "Red roses"],
    cue: "Người ấy vừa tặng bạn một bó hoa hồng đỏ. Bất ngờ, hơi ngại ngùng, cười dịu dàng và cảm ơn thật ấm áp." },
  { id: "f_kiss", gender: "female", emoji: "💋", credits: 30, effect: "kisses", category: "romantic", name: ["Nụ hôn", "Kiss"],
    cue: "Người ấy vừa gửi bạn một nụ hôn. Đỏ mặt, cười khúc khích, gửi lại một nụ hôn gió và nói một câu trêu nhẹ nhàng, tình cảm." },
  { id: "f_lipstick", gender: "female", emoji: "💄", credits: 50, effect: "sparkle", category: "romantic", name: ["Son / nước hoa", "Lipstick / perfume"],
    cue: "Người ấy vừa tặng bạn son môi và nước hoa mini. Thích thú, khen người ấy khéo chọn, hứa sẽ dùng khi gọi cho người ấy." },
  { id: "f_vip", gender: "female", emoji: "💎", credits: 100, effect: "gold", category: "special", name: ["Hộp quà VIP", "VIP gift box"],
    cue: "Người ấy vừa tặng bạn hộp quà bí mật VIP. Thật sự xúc động, mắt sáng lên, nói chậm lại và cảm ơn sâu sắc, chân thành." },
  { id: "m_coffee", gender: "male", emoji: "☕", credits: 5, effect: "steam", category: "playful", name: ["Cà phê đen đá", "Iced black coffee"],
    cue: "Người ấy vừa tặng bạn một lon cà phê đen đá. Cười nhẹ một bên, gật đầu và cảm ơn kiểu thoải mái, đúng tính cách của bạn." },
  { id: "m_cocktail", gender: "male", emoji: "🍸", credits: 15, effect: "sparkle", category: "playful", name: ["Ly cocktail", "Signature cocktail"],
    cue: "Người ấy vừa tặng bạn một ly cocktail. Nâng ly tưởng tượng, nhìn thẳng vào người ấy và rủ uống cùng một cách quyến rũ." },
  { id: "m_kiss", gender: "male", emoji: "💋", credits: 30, effect: "kisses", category: "romantic", name: ["Nụ hôn", "Kiss"],
    cue: "Người ấy vừa gửi bạn một nụ hôn. Cười chậm, ánh mắt ấm lên, đáp lại bằng một câu trêu ngọt ngào, đúng tính cách của bạn." },
  { id: "m_hoodie", gender: "male", emoji: "🧥", credits: 50, effect: "sparkle", category: "romantic", name: ["Áo hoodie ấm", "Warm hoodie"],
    cue: "Người ấy vừa tặng bạn một chiếc áo hoodie ấm. Cười khẽ, xoa gáy, nói mặc vào sẽ nhớ người ấy." },
  { id: "m_vip", gender: "male", emoji: "💎", credits: 100, effect: "gold", category: "special", name: ["Hộp quà VIP", "VIP gift box"],
    cue: "Người ấy vừa tặng bạn hộp quà bí mật VIP. Nhìn sâu vào người ấy, cười chậm và cảm ơn thật lòng, giọng trầm xuống." },
];

export function giftsFor(personaGender: string | null | undefined): Gift[] {
  const gender: GiftGender = personaGender === "male" ? "male" : "female";
  return GIFTS.filter((gift) => gift.gender === gender).sort((a, b) => a.credits - b.credits);
}

/** Text the user "sends" in chat when gifting, so the character reacts and it shows as a gift card. */
export const GIFT_CHAT_PREFIX = "🎁 ";
export const giftChatText = (gift: Gift, vi: boolean) => `${GIFT_CHAT_PREFIX}${gift.emoji} ${vi ? gift.name[0] : gift.name[1]}`;
export function parseGiftChat(text: string): { emoji: string; name: string } | null {
  if (!text.startsWith(GIFT_CHAT_PREFIX)) return null;
  const rest = text.slice(GIFT_CHAT_PREFIX.length).trim();
  const [emoji, ...name] = rest.split(" ");
  return emoji ? { emoji, name: name.join(" ") } : null;
}

export function findGift(id: string): Gift | undefined {
  return GIFTS.find((gift) => gift.id === id);
}

export const giftCueText = (gift: Gift) => `[gift] ${gift.cue}`;

/** One-tap conversation starters shown above the call controls. */
export const QUICK_TOPICS: readonly (readonly [vi: string, en: string])[] = [
  ["Hôm nay của bạn thế nào?", "How was your day?"],
  ["Khen mình một câu đi", "Say something nice to me"],
  ["Đang làm gì đó?", "What are you up to?"],
  ["Kể mình nghe chuyện vui", "Tell me something funny"],
];

/** Per-character spoken delivery for live calls (voice timbre follows the avatar provider). */
export const CALL_VOICE_STYLE: Record<string, string> = {
  "linh-ha-noi": "Giọng nữ Hà Nội mềm, ngọt, có nhịp lên xuống; hay dùng “dạ”, “nhé”, “trời ơi”, cười khúc khích “hihi”, ngập ngừng đáng yêu.",
  vy: "Giọng nữ Sài Gòn tươi, nhanh, hay cười; dùng “nè”, “nghen”, “dễ thương ghê”, “trời đất”; trêu lém lỉnh.",
  hoang: "Giọng nam Sài Gòn trầm, chậm, điềm tĩnh; ít lời, nghỉ lâu giữa câu, cười khẽ bằng mũi; lạnh lùng nhưng cuốn hút.",
  khoi: "Giọng nam trẻ Đà Nẵng ấm, dễ thương; hơi ngượng, cười bẽn lẽn; dùng “hỉ”, “rứa”, “nờ” vừa phải; ngọt ngào nhẹ nhàng.",
  "minh-da-nang": "Giọng nam Đà Nẵng trầm ấm, vững vàng, chín chắn; nói chậm rãi, quan tâm, như người yêu đáng tin cậy.",
  "quan-can-tho": "Giọng nam miền Tây Cần Thơ vui vẻ, chân chất; dùng “dạ nè”, “hen”, “quá trời”; cười sảng khoái, ấm áp.",
};

export function callVoiceStyle(slug: string | null | undefined): string {
  const style = slug ? CALL_VOICE_STYLE[slug] : undefined;
  return style ? `\nGIỌNG NÓI & CÁCH THỂ HIỆN: ${style}` : "";
}
