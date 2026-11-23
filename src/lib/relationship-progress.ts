/** Relationship levels. Thresholds must match the server's stage scoring. */
export const LEVEL_THRESHOLDS = [0, 15, 40, 80, 150, 250] as const;

export const LEVELS = [
  { vi: "Mới quen", en: "New acquaintance", emoji: "👋", unlockVi: "Trò chuyện cơ bản", unlockEn: "Everyday chats" },
  { vi: "Bạn bè", en: "Friends", emoji: "😊", unlockVi: "Kể chuyện đời thường, gửi ảnh ngẫu hứng", unlockEn: "Everyday stories and candid photos" },
  { vi: "Bạn thân", en: "Good friends", emoji: "🤝", unlockVi: "Nhật ký riêng và chuyện quá khứ", unlockEn: "Private diary entries and backstory" },
  { vi: "Tri kỷ", en: "Close confidant", emoji: "💛", unlockVi: "Tin nhắn thoại thủ thỉ ban đêm", unlockEn: "Late-night voice whispers" },
  { vi: "Rung động", en: "Crush", emoji: "💗", unlockVi: "Biệt danh riêng và chuyện chỉ hai người biết", unlockEn: "Pet names and inside jokes" },
  { vi: "Hẹn hò", en: "Dating", emoji: "💞", unlockVi: "Mối quan hệ trọn vẹn", unlockEn: "A full relationship" },
] as const;

export function levelFor(score: number): number {
  let level = 0;
  LEVEL_THRESHOLDS.forEach((min, i) => { if (score >= min) level = i; });
  return level;
}

/** Progress from 0 to 1 toward the next level (1 at max level). */
export function progressFor(score: number) {
  const level = levelFor(score);
  const min = LEVEL_THRESHOLDS[level]!;
  const next = LEVEL_THRESHOLDS[level + 1];
  if (next === undefined) return { level, ratio: 1, toNext: 0 };
  return { level, ratio: Math.min(1, Math.max(0, (score - min) / (next - min))), toNext: next - score };
}

export function daysKnown(since: string, now: Date = new Date()): number {
  return Math.max(1, Math.floor((now.getTime() - new Date(since).getTime()) / 86400000) + 1);
}
