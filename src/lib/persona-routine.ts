/** A character's daily life rhythm, in Vietnam time (UTC+7). Pure and deterministic. */
export type Pace = "fast" | "normal" | "slow";
export type Routine = { key: string; emoji: string; vi: string; en: string; pace: Pace; promptVi: string };

type Block = { from: number; to: number; weekend?: boolean } & Omit<Routine, "key"> & { key: string };

const CITY: Record<string, { vi: string; en: string }> = {
  bac: { vi: "Hồ Tây", en: "West Lake" }, trung: { vi: "sông Hương", en: "the Perfume River" },
  nam: { vi: "Quận 1", en: "District 1" }, tay: { vi: "bến Ninh Kiều", en: "Ninh Kieu wharf" },
};

function blocks(region: string): Block[] {
  const spot = CITY[region] ?? CITY["bac"]!;
  return [
    { key: "sleep", from: 0, to: 6, emoji: "😴", vi: "Đang ngủ", en: "Asleep", pace: "slow", promptVi: "Bạn vừa bị tin nhắn đánh thức, còn ngái ngủ, nhắn ngắn và lười." },
    { key: "wake", from: 6, to: 8, emoji: "☕", vi: "Mới dậy, pha cà phê", en: "Just woke up, making coffee", pace: "normal", promptVi: "Bạn vừa dậy, đang pha cà phê, còn hơi lười." },
    { key: "commute", from: 8, to: 9, emoji: "🛵", vi: "Đang chạy xe đi làm", en: "Riding to work", pace: "slow", promptVi: "Bạn đang tạt vào lề/kẹt xe nên nhắn vội, rất ngắn." },
    { key: "work", from: 9, to: 12, emoji: "💻", vi: "Đang làm việc", en: "At work", pace: "slow", promptVi: "Bạn đang làm việc, tranh thủ lúc rảnh để nhắn, có thể nói sếp đang gọi." },
    { key: "lunch", from: 12, to: 13.5, emoji: "🍜", vi: "Đang ăn trưa", en: "Having lunch", pace: "fast", promptVi: "Bạn đang nghỉ trưa, ăn quán gần chỗ làm, rảnh để tám." },
    { key: "work", from: 13.5, to: 17.5, emoji: "💻", vi: "Đang làm việc", en: "At work", pace: "slow", promptVi: "Bạn đang làm buổi chiều, hơi mệt, tranh thủ nhắn." },
    { key: "evening", from: 17.5, to: 19.5, emoji: "🛒", vi: "Đi chợ, về nhà", en: "Heading home, grabbing groceries", pace: "normal", promptVi: "Bạn vừa tan làm, đang ghé chợ mua đồ về nấu." },
    { key: "relax", from: 19.5, to: 22.5, emoji: "🌆", vi: `Thư giãn gần ${spot.vi}`, en: `Chilling near ${spot.en}`, pace: "fast", promptVi: `Bạn đang thư giãn buổi tối gần ${spot.vi}, rảnh và thích tám chuyện.` },
    { key: "night", from: 22.5, to: 24, emoji: "🌙", vi: "Nằm nghe nhạc trước khi ngủ", en: "Winding down with music", pace: "normal", promptVi: "Bạn đang nằm nghe nhạc chuẩn bị ngủ, nhắn nhẹ nhàng, thủ thỉ." },
    // Weekend overrides
    { key: "brunch", from: 8, to: 12, weekend: true, emoji: "🥐", vi: "Cà phê cuối tuần", en: "Weekend coffee", pace: "fast", promptVi: "Hôm nay cuối tuần, bạn đang ngồi cà phê thong thả." },
    { key: "outing", from: 13.5, to: 17.5, weekend: true, emoji: "🚶", vi: "Đi dạo cuối tuần", en: "Out for a weekend stroll", pace: "normal", promptVi: "Cuối tuần bạn đang đi dạo/đi chơi với bạn bè." },
  ];
}

/** Vietnam wall-clock parts for a moment in time. */
export function vnClock(now: Date) {
  const vn = new Date(now.getTime() + 7 * 3600000);
  const day = vn.getUTCDay();
  return { hour: vn.getUTCHours() + vn.getUTCMinutes() / 60, weekend: day === 0 || day === 6 };
}

export function routineFor(region: string, now: Date = new Date()): Routine {
  const { hour, weekend } = vnClock(now);
  const all = blocks(region);
  const hit = (weekend && all.find((b) => b.weekend && hour >= b.from && hour < b.to))
    || all.find((b) => !b.weekend && hour >= b.from && hour < b.to) || all[0]!;
  const { from: _f, to: _t, weekend: _w, ...routine } = hit;
  return routine;
}

/** Extra wait before she starts typing, so busy moments feel busy. */
export function paceDelay(pace: Pace): number {
  return pace === "slow" ? 2200 : pace === "normal" ? 800 : 0;
}
