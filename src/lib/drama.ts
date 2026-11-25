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
export type EvidenceKind = "grab" | "story" | "voice";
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
export function canAct(access: RoomAccess, unlocked: boolean) { return unlocked || access === "pass" || access === "paid"; }
export function freeLinesLeft(shown: number) { return Math.max(0, FREE_LINE_LIMIT - shown); }

/** Read "[bpm=140][lie][grab: caption]" tags the director prepends to a line. */
export function parseRich(line: DramaLine): RichLine {
  let text = line.text; let bpm = 0; let lying = false; let evidence: RichLine["evidence"];
  for (;;) {
    const m = text.match(/^\s*\[([^\]]{1,120})\]\s*/);
    if (!m) break;
    const tag = m[1]!.trim();
    const b = tag.match(/^bpm\s*=\s*(\d{2,3})$/i);
    const e = tag.match(/^(grab|story|voice)\s*:\s*(.+)$/i);
    if (b) bpm = Math.min(190, Math.max(55, Number(b[1])));
    else if (/^(lie|xạo|lying)$/i.test(tag)) lying = true;
    else if (e) evidence = { kind: e[1]!.toLowerCase() as EvidenceKind, caption: e[2]!.trim().slice(0, 100) };
    text = text.slice(m[0].length);
  }
  if (!bpm) bpm = lying ? 145 : 78;
  return { speaker: line.speaker, text: text.trim() || line.text, bpm, lying, evidence };
}

/** The live crowd poll shows once, after the third round. */
export function shouldPoll(round: number, polled: boolean) { return !polled && round >= 3; }
