// Pure rules for when a companion reply is delivered as a voice note in chat.
// Rhythm, like a real person: several plain texts, then an occasional short voice note.
// Southern (nè, nha, hông) and northern (nhé, nhỉ, đấy) closeness particles both qualify.
const INTIMATE_PARTICLES = /(nè|nha|hửm|hông|nhé|nhỉ|đấy|nhớ|ngủ|thương|em ơi|anh ơi|dậy chưa|về chưa|ngoan|miss|sleep|dream|night)/i;
export const VOICE_NOTE_MAX_CHARS = 120;
export const VOICE_NOTE_MIN_GAP = 4; // at least 4 companion texts between voice notes
export const VOICE_NOTE_MAX_GAP = 7; // after 7 plain texts, the next suitable line is spoken

const EMOJI_ONLY = /^(\p{Extended_Pictographic}|\u200d|\ufe0f|\s)+$/u;

export function canVoice(text: string): boolean {
  const line = text.trim();
  if (!line || line.length > VOICE_NOTE_MAX_CHARS) return false;
  if (/https?:\/\//i.test(line) || line.startsWith("🎁") || line.startsWith("📞")) return false;
  return !EMOJI_ONLY.test(line);
}

type Msg = { id: string; from: string; text?: string | undefined; image?: string | undefined };

/** Picks voice-note ids from the thread. Depends only on earlier messages, so old bubbles never flip. */
export function pickVoiceNotes(messages: readonly Msg[]): Set<string> {
  const picked = new Set<string>();
  let since = 0;
  for (const m of messages) {
    if (m.from === "me" || !m.text) continue;
    if (EMOJI_ONLY.test(m.text.trim())) continue; // emoji drops don't count as texts
    since += 1;
    if (m.image || !canVoice(m.text) || since <= VOICE_NOTE_MIN_GAP) continue;
    if (INTIMATE_PARTICLES.test(m.text) || since > VOICE_NOTE_MAX_GAP) { picked.add(m.id); since = 0; }
  }
  return picked;
}

/** Estimated spoken length in seconds before audio loads (relaxed Shendeng pace). */
export function estimateSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 2.4));
}
