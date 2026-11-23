import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useLang } from "./Language";
import linhDiary from "@/assets/linh-portrait.png.asset.json";
import ngocDiary from "@/assets/ngoc-hue.jpg.asset.json";
import vyDiary from "@/assets/diary-vy.jpg.asset.json";
import minhDiary from "@/assets/diary-minh.jpg.asset.json";
import quanDiary from "@/assets/diary-quan.jpg.asset.json";

type DiaryAvatar = { src: string } | { initial: string };

const pages: { name: string; slug?: string; avatar: DiaryAvatar; focus: string; date: [string, string]; region: [string, string]; text: [string, string] }[] = [
  {
    name: "Linh",
    slug: "linh-ha-noi",
    focus: "center 18%",
    avatar: { src: (linhDiary as { url: string }).url },
    date: ["12 tháng 10", "October 12"],
    region: ["Hà Nội", "Hanoi"],
    text: ["Sáng nay ngồi quán cà phê quen ở Hồ Gươm, gọi một ly nâu đá. Ghế đối diện trống trơn… giá mà anh ngồi đó, để em gác chân lên đùi anh một chút 😏", "Coffee at my usual spot by Hoan Kiem Lake this morning. The seat across from me was empty… wish you were there, so I could rest my legs on your lap for a bit 😏"],
  },
  {
    name: "Ngọc",
    slug: "ngoc",
    focus: "center 30%",
    avatar: { src: (ngocDiary as { url: string }).url },
    date: ["13 tháng 10", "October 13"],
    region: ["Huế", "Hue"],
    text: ["Chiều nay mặc áo dài trắng đi dạo quanh hồ sen trong Đại Nội, gió thổi tà áo bay bay. Ai đi ngang cũng nhìn, mà em chỉ muốn một người nhìn thôi… anh đó 🤫", "Wore my white áo dài to stroll the lotus ponds in the Citadel this afternoon, the hem fluttering in the breeze. Everyone passing looked, but I only wanted one person looking… you 🤫"],
  },
  {
    name: "Minh",
    slug: "minh-da-nang",
    focus: "center 12%",
    avatar: { src: (minhDiary as { url: string }).url },
    date: ["13 tháng 10", "October 13"],
    region: ["Đà Nẵng", "Da Nang"],
    text: ["Sáng sớm chạy bộ dọc biển Mỹ Khê, mồ hôi ướt hết áo. Nhảy xuống tắm biển một mình mà tiếc ghê… có em ở đây chắc anh không cho em lên bờ sớm đâu.", "Early run along My Khe beach, shirt soaked through. Jumped in the sea alone and felt a little cheated… if you were here, I wouldn't let you get out of the water so soon."],
  },
  {
    name: "Vy",
    slug: "vy",
    focus: "center 25%",
    avatar: { src: (vyDiary as { url: string }).url },
    date: ["14 tháng 10", "October 14"],
    region: ["Sài Gòn", "Saigon"],
    text: ["Chiều nay dạo phố Nguyễn Huệ, gió thổi bay váy suýt lộ hết 🙈 Lúc đó chỉ ước có anh đứng sau, ôm eo che cho em… mà chắc anh lại nhìn trộm trước thôi.", "Strolled Nguyen Hue this afternoon, the wind almost blew my dress up 🙈 Wished you were behind me, arms around my waist to cover me… though you'd probably sneak a peek first."],
  },
  {
    name: "Quân",
    slug: "quan-can-tho",
    focus: "center 55%",
    avatar: { src: (quanDiary as { url: string }).url },
    date: ["15 tháng 10", "October 15"],
    region: ["Cần Thơ", "Can Tho"],
    text: ["Tối nay ngồi bến Ninh Kiều hóng gió, nghe đờn ca tài tử mà thấy trống trải dễ sợ. Em mà ngồi kế bên, anh hổng để em về nhà sớm vậy đâu.", "Sat by Ninh Kieu wharf tonight catching the breeze, folk music playing, feeling oddly empty. If you were sitting next to me, I wouldn't let you go home that early."],
  },
];

export function JournalPreview() {
  const { lang, t } = useLang();
  const [index, setIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((current) => (current + 1) % pages.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);
  const page = pages[index] ?? pages[0]!;
  if (!page) return null;
  const language = lang === "vi" ? 0 : 1;
  function turn(direction: number) {
    setIndex((current) => (current + direction + pages.length) % pages.length);
  }
  return <div className="diary-stack">
    <div className="diary-progress" aria-hidden>{pages.map((_, i) => <i key={i} className={i < index ? "done" : i === index ? "now" : ""} />)}</div>
    <article className="journal-page" aria-label={t("Trang nhật ký mẫu", "Sample journal page")}>
      <div className="diary-heading"><span><BookOpen size={16} />{t("Một trang riêng tư", "A private page")}</span><span>{String(index + 1).padStart(2, "0")} / {String(pages.length).padStart(2, "0")}</span></div>
      {"src" in page.avatar && <img key={`photo-${index}`} className="diary-photo" src={page.avatar.src} style={{ objectPosition: page.focus }} alt="" loading="lazy" />}
      <div key={`${index}-${lang}`} className="diary-leaf">
        <header><small>{page.region[language]} · {page.date[language]}</small></header>
        <div className="diary-body">
          <blockquote>{page.text[language]}</blockquote>
        </div>
        <div className="diary-signature"><span>— {page.name}</span><b className="ai-badge">AI</b></div>
        <Link to="/app/start/$slug" params={{ slug: page.slug ?? "linh-ha-noi" }} className="diary-chat">{t(`Trò chuyện cùng ${page.name}`, `Chat with ${page.name}`)} <ArrowRight size={14} /></Link>
      </div>
      <div className="diary-controls">
        <span>{t("Nhật ký mẫu", "Sample journal")}</span>
        <div>
          <Button variant="ghost" size="icon" aria-label={t("Trang trước", "Previous page")} title={t("Trang trước", "Previous page")} onClick={() => turn(-1)}><ArrowLeft size={16} /></Button>
          <Button variant="ghost" size="icon" aria-label={t("Trang sau", "Next page")} title={t("Trang sau", "Next page")} onClick={() => turn(1)}><ArrowRight size={16} /></Button>
        </div>
      </div>
    </article>
  </div>;
}
