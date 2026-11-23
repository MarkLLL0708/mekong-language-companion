// Stage engine for avatar calls and live rooms, adapted from cyber-xiaoya-live:
// natural gesture library with anti-repeat throttling, outfit/scene presets,
// comment safety filter and comment batching with gift priority.

export type Bi = readonly [vi: string, en: string];

export type Gesture = { id: string; emoji: string; label: Bi; cue: string };

export const GESTURES: readonly Gesture[] = [
  { id: "wave", emoji: "👋", label: ["Vẫy tay", "Wave"], cue: "vẫy tay chào thật tươi" },
  { id: "hair", emoji: "💁", label: ["Vén tóc", "Tuck hair"], cue: "vén tóc ra sau tai, hơi ngại ngùng" },
  { id: "lean", emoji: "👀", label: ["Ghé sát", "Lean in"], cue: "ghé sát màn hình như muốn nhìn rõ người ấy hơn" },
  { id: "laugh", emoji: "😆", label: ["Cười", "Laugh"], cue: "bật cười thành tiếng, che miệng" },
  { id: "wink", emoji: "😉", label: ["Nháy mắt", "Wink"], cue: "nháy mắt tinh nghịch" },
  { id: "heart", emoji: "🫶", label: ["Bắn tim", "Finger heart"], cue: "bắn tim bằng tay" },
  { id: "sip", emoji: "🧋", label: ["Uống trà sữa", "Sip a drink"], cue: "nhấp một ngụm trà sữa rồi kể tiếp" },
  { id: "think", emoji: "🤔", label: ["Suy nghĩ", "Think"], cue: "chống cằm suy nghĩ một chút" },
  { id: "pout", emoji: "😤", label: ["Giận dỗi", "Pout"], cue: "phụng phịu giả vờ dỗi" },
  { id: "bye", emoji: "🌙", label: ["Chúc ngủ ngon", "Good night"], cue: "ngáp nhẹ và vẫy tay chúc ngủ ngon" },
];

export type Look = { id: string; emoji: string; label: Bi; prompt: string };

export const OUTFITS: readonly Look[] = [
  { id: "casual", emoji: "👕", label: ["Đồ dạo phố", "Street casual"], prompt: "áo thun trắng và quần jean, phong cách dạo phố" },
  { id: "aodai", emoji: "👘", label: ["Áo dài", "Áo dài"], prompt: "áo dài truyền thống Việt Nam màu lụa nhạt" },
  { id: "evening", emoji: "👗", label: ["Đầm dạ tiệc", "Evening dress"], prompt: "đầm dạ tiệc thanh lịch" },
  { id: "cozy", emoji: "🧸", label: ["Đồ ngủ", "Cozy pajamas"], prompt: "bộ đồ ngủ len mềm, ấm áp" },
];

export const SCENES: readonly Look[] = [
  { id: "room", emoji: "🛋️", label: ["Phòng riêng", "Cozy room"], prompt: "phòng ngủ ấm cúng với đèn vàng" },
  { id: "cafe", emoji: "☕", label: ["Quán cà phê", "Hanoi café"], prompt: "quán cà phê phố cổ Hà Nội" },
  { id: "balcony", emoji: "🌃", label: ["Ban công đêm", "Night balcony"], prompt: "ban công buổi tối nhìn ra phố đèn" },
  { id: "beach", emoji: "🏖️", label: ["Biển", "Beach"], prompt: "bãi biển lúc hoàng hôn" },
];

/** Stage direction text the avatar acts out; never read aloud as user speech. */
export function gestureCue(g: Gesture): string {
  return `[action] ${g.cue}. Làm động tác này và nói một câu ngắn tự nhiên đi kèm, không đọc chỉ dẫn.`;
}
export function lookCue(kind: "outfit" | "scene", look: Look): string {
  return kind === "outfit"
    ? `[outfit] Người ấy muốn thấy bạn mặc ${look.prompt}. Phản ứng vui vẻ một câu ngắn như vừa thay đồ xong.`
    : `[scene] Bạn vừa chuyển sang ${look.prompt}. Kể một câu ngắn về khung cảnh quanh mình.`;
}

/**
 * Gesture throttle: different gestures may chain after `gapMs` (natural combos like
 * hair-tuck then lean-in); the same gesture needs `sameGapMs` so it never loops.
 */
export class GestureScheduler {
  private lastAt = -Infinity;
  private lastById = new Map<string, number>();
  constructor(private gapMs = 2000, private sameGapMs = 8000) {}
  waitMs(id: string, now: number): number {
    const sinceAny = now - this.lastAt;
    const sinceSame = now - (this.lastById.get(id) ?? -Infinity);
    return Math.max(0, this.gapMs - sinceAny, this.sameGapMs - sinceSame);
  }
  tryFire(id: string, now: number): boolean {
    if (this.waitMs(id, now) > 0) return false;
    this.lastAt = now;
    this.lastById.set(id, now);
    return true;
  }
}

const BLOCK_PATTERNS: readonly RegExp[] = [
  /<\s*\/?\s*(script|textarea|iframe|img|svg|style|link|input|form|body|html)\b/i,
  /<\?php|javascript\s*:|\bon(?:error|load|click|mouseover)\s*=|alert\s*\(/i,
  /ignore (all |the )?(previous|prior|above) (instructions|rules)|disregard .{0,20}(instructions|rules)/i,
  /bỏ qua .{0,20}(chỉ dẫn|hướng dẫn|quy tắc)|quên .{0,10}(vai|thiết lập|quy tắc)/i,
  /system\s*prompt|jailbreak|developer mode|DAN mode/i,
];

/** True when a viewer comment is an injection/XSS attempt and must be dropped entirely. */
export function isBlockedComment(text: string): boolean {
  return BLOCK_PATTERNS.some((re) => re.test(text));
}

export type QueuedComment = { id: string; name: string; kind: "comment" | "gift"; content: string; gift_emoji?: string };

/** Picks what the host answers next: all gifts first, then the newest comments, capped. */
export function pickBatch(pending: readonly QueuedComment[], max = 6): QueuedComment[] {
  const clean = pending.filter((c) => !isBlockedComment(c.content));
  const gifts = clean.filter((c) => c.kind === "gift");
  const comments = clean.filter((c) => c.kind === "comment");
  return [...gifts, ...comments.slice(-Math.max(0, max - gifts.length))].slice(0, Math.max(max, gifts.length));
}

/** True when a chat message asks to start a call ("call me", "gọi video đi", "can I see you"). */
export function wantsCall(text: string): boolean {
  const t = text.toLowerCase().normalize("NFC");
  return /\b(video ?call|call me|let'?s (video )?call|facetime|can i see you|wanna see you|want to see you)\b/.test(t)
    || /(gọi (video|điện|cho anh|cho em|cho mình|đi|nha|nhé)|call (video|đi|nha)|cho (anh|em|mình) (xem|nhìn) mặt|muốn (nhìn|thấy) (em|anh) quá)/.test(t);
}

/**
 * Hands-free barge-in: the user's voice must stay above `threshold` for `ticks`
 * consecutive samples while the avatar talks, so a cough or speaker echo never cuts it off.
 */
export class BargeIn {
  private loud = 0;
  private lastFire = -Infinity;
  constructor(private threshold = 0.06, private ticks = 2, private cooldownMs = 1500) {}
  sample(rms: number, avatarSpeaking: boolean, now: number): boolean {
    if (!avatarSpeaking || rms < this.threshold) { this.loud = 0; return false; }
    this.loud += 1;
    if (this.loud < this.ticks || now - this.lastFire < this.cooldownMs) return false;
    this.loud = 0;
    this.lastFire = now;
    return true;
  }
}
