// Quick chat reactions: 10 free per day (Vietnam time), then 1 credit each.
// The database send_chat_reaction function is authoritative; this mirrors it for labels and tests.
export const FREE_REACTIONS_PER_DAY = 10;
export const REACTION_OVERAGE_CREDITS = 1;
export const REACTIONS = ["👋", "🤗", "😘", "😂", "🥰", "🔥", "❤️", "👊", "🙈", "🥺"] as const;
export type Reaction = (typeof REACTIONS)[number];

export function reactionCost(usedToday: number): number {
  return usedToday < FREE_REACTIONS_PER_DAY ? 0 : REACTION_OVERAGE_CREDITS;
}

const EMOJI_ONLY = /^(\p{Extended_Pictographic}|\u200d|\ufe0f|\s){1,8}$/u;
/** Suggest a reply reaction when the character sends an emoji-only message. */
export function sendBackFor(text: string | undefined): Reaction | null {
  if (!text || !EMOJI_ONLY.test(text)) return null;
  const first = [...text.trim()][0] ?? "";
  if ("👋🖐✋".includes(first)) return "👋";
  if ("😘💋😚".includes(first)) return "😘";
  if ("🤗🫂".includes(first)) return "🤗";
  if ("😂🤣😆".includes(first)) return "😂";
  if ("🔥".includes(first)) return "🔥";
  if ("👊🤜".includes(first)) return "👊";
  if ("❤🥰😍💕💖".includes(first)) return "🥰";
  return "❤️";
}
