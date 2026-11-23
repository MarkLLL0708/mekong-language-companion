// Full-screen reaction effects: which emoji fly across the screen for each reaction, and price-per-day framing.
const SWARMS: Record<string, string[]> = {
  "😘": ["💋", "💋", "😘", "❤️", "💕"], "💋": ["💋", "💋", "❤️", "💗"], "🥰": ["🥰", "💖", "💕", "❤️"],
  "❤️": ["❤️", "💖", "💗", "💕"], "🔥": ["🔥", "🔥", "✨", "💥"], "😂": ["😂", "🤣", "😆"],
  "🤗": ["🤗", "🫂", "💛"], "👋": ["👋", "✨"], "👊": ["👊", "💥", "✨"], "🙈": ["🙈", "🙊", "💗"], "🥺": ["🥺", "💧", "🤍"],
};
const EMOJI_ONLY = /^(\p{Extended_Pictographic}|\u200d|\ufe0f|\s){1,8}$/u;

/** Emoji to scatter across the screen for a reaction, or null when the text is not emoji-only. */
export function burstSwarm(text: string): string[] | null {
  const line = text.trim();
  if (!line || !EMOJI_ONLY.test(line)) return null;
  const first = [...line][0] ?? "";
  const key = Object.keys(SWARMS).find((k) => k.startsWith(first));
  return key ? SWARMS[key]! : [line];
}

/** Rounded daily price for a pass, e.g. 499,000đ / 30 days → 17,000đ/day. */
export function pricePerDay(priceVnd: number, days: number): number {
  if (days <= 0) return priceVnd;
  return Math.ceil(priceVnd / days / 1000) * 1000;
}
