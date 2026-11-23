// Pure rules for a character's daily story moments (BeReal-style).
// Moments are picked deterministically per character per day, and only
// moments whose time slot has already passed today are shown.

export type StorySlot = "morning" | "noon" | "evening" | "night";
export type StoryMoment = { id: string; slot: StorySlot; hour: number; image: string; caption: [string, string] };

export const SLOT_HOURS: Record<StorySlot, number> = { morning: 7, noon: 12, evening: 18, night: 22 };
const SLOTS: StorySlot[] = ["morning", "noon", "evening", "night"];

const CAPTIONS: Record<StorySlot, [string, string][]> = {
  morning: [["Cà phê sáng đầu tiên, chưa tỉnh hẳn 😴", "First coffee of the day, not awake yet 😴"], ["Sáng nay trời mát ghê", "Such a cool morning today"], ["Đi chợ sớm với mẹ nè", "Early market run with mom"]],
  noon: [["Trưa nay ăn gì đây ta?", "What should I eat for lunch?"], ["Nắng gắt quá, trốn vô quán trà", "Way too sunny, hiding in a tea shop"], ["Nghỉ trưa 15 phút thôi", "Just a 15-minute lunch break"]],
  evening: [["Tan làm rồi, đi dạo chút", "Off work, going for a little walk"], ["Hoàng hôn hôm nay đẹp lắm", "The sunset is so pretty today"], ["Chợ đêm đông vui ghê", "The night market is so lively"]],
  night: [["Chưa ngủ được… ai còn thức hông?", "Can't sleep… anyone still up?"], ["Nghe nhạc trước khi ngủ", "Some music before bed"], ["Ngày dài quá, mai gặp nha", "Long day, see you tomorrow"]],
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function dayKey(now: Date): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/** Today's moments for one character, up to 3, oldest first. Empty when it has no photos. */
export function dailyMoments(slug: string, images: readonly string[], now: Date): StoryMoment[] {
  if (!images.length) return [];
  const day = dayKey(now);
  const seed = hash(`${slug}|${day}`);
  const skip = SLOTS[1 + (seed % 3)]!; // one later slot is skipped each day so it feels unplanned; mornings always post
  return SLOTS.filter((s) => s !== skip && SLOT_HOURS[s] <= now.getHours()).map((slot, i) => {
    const options = CAPTIONS[slot];
    const pick = hash(`${seed}|${slot}`);
    return { id: `${slug}-${day}-${slot}`, slot, hour: SLOT_HOURS[slot], image: images[(pick + i) % images.length]!, caption: options[pick % options.length]! };
  });
}

/** Story reply text sent into the private chat. */
export function storyReplyText(caption: string, reply: string): string {
  return `📸 "${caption}" — ${reply.trim()}`;
}
