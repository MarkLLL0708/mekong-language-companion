import { SEAT_ENDINGS, type HotSeat } from "./drama";

type L = "vi" | "en";
export type HeadlineInput = { seat: HotSeat; cast: string[]; scenarioTitle: string; ending: string; proofKind?: string | undefined; seed: number; lang: L };
export type Headline = { kicker: string; headline: string; hook: string; caption: string };

const PROOF: Record<string, [string, string]> = {
  grab: ["hóa đơn Grab lúc nửa đêm", "a midnight Grab receipt"], bill: ["hóa đơn nhà hàng", "a restaurant bill"],
  bank: ["thông báo chuyển khoản", "a bank alert"], story: ["story Instagram", "an Instagram story"],
  voice: ["một đoạn ghi âm", "a leaked voice note"], location: ["định vị trực tiếp", "a live location pin"],
};
const pick = <T,>(xs: readonly T[], seed: number) => xs[Math.abs(seed) % xs.length] as T;

/** Tabloid copy built from what actually happened in the room: scenario, proof and ending. */
export function dramaHeadline({ seat, cast, scenarioTitle, ending, proofKind, seed, lang }: HeadlineInput): Headline {
  const vi = lang === "vi";
  const [a = "?", b = "?"] = cast;
  const id = SEAT_ENDINGS[seat].find((e) => e.id === ending || e.en === ending || e.vi === ending)?.id ?? "";
  const proof = PROOF[proofKind ?? ""]?.[vi ? 0 : 1] ?? (vi ? "bằng chứng không thể chối" : "undeniable receipts");
  const H: Record<string, [string[], string[]]> = {
    pickone: [[`BẮT CÁ HAI TAY BỊ LẬT TẨY — CHỈ MỘT NGƯỜI Ở LẠI!`, `${a} HAY ${b}? CUỘC CHỌN LỰA ĐAU LÒNG NHẤT NĂM`], [`CAUGHT TWO-TIMING — ONLY ONE GETS TO STAY!`, `${a} OR ${b}? THE MOST BRUTAL CHOICE OF THE YEAR`]],
    beg: [[`QUỲ GỐI XIN THA THỨ SAU KHI ${proof.toUpperCase()} BỊ TUNG RA`, `NƯỚC MẮT, LỜI XIN LỖI VÀ ${a.toUpperCase()} KHÔNG TIN NỮA`], [`ON THEIR KNEES AFTER ${proof.toUpperCase()} LEAKED`, `TEARS, APOLOGIES — AND ${a.toUpperCase()} ISN'T BUYING IT`]],
    ghost: [[`BỊ DỒN VÀO GÓC — BLOCK CẢ NHÓM RỒI BIẾN MẤT!`, `${a} VÀ ${b} BỊ BỎ LẠI GIỮA ĐÊM`], [`CORNERED, THEN GHOSTED EVERYONE!`, `${a} AND ${b} LEFT ON READ FOREVER`]],
    sideA: [[`PHE ĐÃ CHỌN: ${a.toUpperCase()} VS ${b.toUpperCase()} CHÍNH THỨC TOANG`, `TÌNH BẠN ${a.toUpperCase()}–${b.toUpperCase()} VỠ VỤN VÌ ${proof.toUpperCase()}`], [`SIDES TAKEN: ${a.toUpperCase()} VS ${b.toUpperCase()} IS OFFICIALLY OVER`, `${a.toUpperCase()} & ${b.toUpperCase()}'S FRIENDSHIP SHATTERED BY ${proof.toUpperCase()}`]],
    makeup: [[`TƯỞNG TOANG MÀ LẠI ÔM NHAU — AI TIN NỔI?`, `${a} VÀ ${b} LÀM HÒA SAU TRẬN CHIẾN NẢY LỬA`], [`THEY HUGGED IT OUT?! NOBODY SAW THAT COMING`, `${a} & ${b} MAKE UP AFTER A SCORCHING WAR`]],
    leave: [[`GROUP CHAT NỔ TUNG — NHÂN CHỨNG BỎ CHẠY!`, `QUÁ CĂNG: KHÔNG AI CHỊU NỔI ${a.toUpperCase()} VÀ ${b.toUpperCase()}`], [`GROUP CHAT EXPLODES — THE WITNESS FLEES!`, `TOO MESSY: NOBODY CAN HANDLE ${a.toUpperCase()} & ${b.toUpperCase()}`]],
  };
  const fallback: [string[], string[]] = [[`PHỐT CĂNG: ${a.toUpperCase()} VS ${b.toUpperCase()}`], [`SCANDAL: ${a.toUpperCase()} VS ${b.toUpperCase()}`]];
  const headline = pick((H[id] ?? fallback)[vi ? 0 : 1], seed);
  const kicker = pick(vi ? ["🚨 PHỐT CỰC CĂNG", "☕ TRÀ NÓNG ĐỘC QUYỀN", "💣 BIẾN LỚN ĐÊM NAY"] : ["🚨 SCANDAL ALERT", "☕ EXCLUSIVE TEA", "💣 TONIGHT'S BIGGEST MESS"], seed);
  const hook = vi ? `Vụ “${scenarioTitle}” vỡ lở khi ${proof} lộ ra. Không ai ngờ cái kết này…` : `“${scenarioTitle}” blew up the moment ${proof} came out. Nobody saw this ending coming…`;
  const caption = vi ? `${kicker} ${headline} 😱 ${hook} Vào hóng xem ai nói dối 🍿👇` : `${kicker} ${headline} 😱 ${hook} Come see who's lying 🍿👇`;
  return { kicker, headline, hook, caption };
}
