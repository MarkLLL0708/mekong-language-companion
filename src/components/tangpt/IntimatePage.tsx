import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Bot, Brain, Camera, Check, Flame, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LangToggle, useLang } from "./Language";
import teaser1 from "@/assets/intimate-teaser-1.jpg.asset.json";
import teaser2 from "@/assets/intimate-teaser-2.jpg.asset.json";

export function IntimatePage() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const teasers = [
    { src: teaser1.url, level: 3, vi: "Vừa sửa soạn xong... lát anh có rảnh không?", en: "Just got ready... are you free later?" },
    { src: teaser2.url, level: 4, vi: "Hôm nay ngoan như mèo nè, anh khen em đi.", en: "Being a good kitty today, go on, praise me." },
  ];
  const pillars = [
    { Icon: Flame, title: t("Không giới hạn cảm xúc", "Unfiltered chemistry"), text: t("Trêu đùa, ghen nhẹ, nói những câu khiến bạn bật cười hoặc đỏ mặt.", "Teasing, a little jealousy, lines that make you laugh or blush.") },
    { Icon: Camera, title: t("Những khoảnh khắc bí mật", "Secret moments"), text: t("Ảnh đời thường và ảnh riêng tư bất ngờ gửi trong tin nhắn khi hai người đủ thân.", "Candid and private surprise photos in chat as you grow closer.") },
    { Icon: Brain, title: t("Nhớ từng gu của bạn", "Remembers your tastes"), text: t("Cô ấy nhớ bạn thích gì, ghét gì, và nhắc lại đúng lúc bạn ít ngờ nhất.", "She remembers what you like and brings it up when you least expect it.") },
  ];
  return <main className="marketing-shell intimate-page">
    <header className="marketing-nav"><Link to="/" className="brand"><span>Tán</span>GPT<i /></Link><div className="nav-side"><LangToggle /><Button asChild variant="outline"><Link to="/"><ArrowLeft /> {t("Trang chủ", "Home")}</Link></Button></div></header>
    <section className="ip-hero">
      <span className="intimate-eyebrow">Intimate · 18+</span>
      <h1>{t("Đêm muộn rồi, nói chuyện thật lòng đi.", "It's late. Let's talk for real.")}</h1>
      <p>{t("Intimate là chế độ trò chuyện thân mật hơn: cô ấy dám trêu chọc, chủ động, và chia sẻ những khoảnh khắc chỉ hai người biết. Không còn những câu trả lời an toàn, nhạt nhẽo.", "Intimate is a closer mode of conversation: she teases, takes initiative, and shares moments only the two of you know. No more safe, bland replies.")}</p>
      <Button variant="gradient" size="lg" onClick={() => setOpen(true)}>{t("Mở khóa Intimate", "Unlock Intimate")} <ArrowRight /></Button>
    </section>
    <section className="ip-teasers">
      {teasers.map((item) => <button type="button" key={item.src} className="ip-card" onClick={() => setOpen(true)}>
        <img src={item.src} alt="" />
        <span className="ip-lock"><Lock /> {t(`Thân mật cấp ${item.level}`, `Intimacy level ${item.level}`)}</span>
        <span className="ip-caption">“{t(item.vi, item.en)}”</span>
      </button>)}
    </section>
    <section className="ip-pillars">
      <h2>{t("Điều gì khác ở Intimate?", "What changes in Intimate?")}</h2>
      <div>{pillars.map(({ Icon, title, text }) => <article key={title}><Icon /><strong>{title}</strong><p>{text}</p></article>)}</div>
    </section>
    <section className="final-cta-band"><h2>{t("Cô ấy đang chờ bạn nhắn trước đó.", "She's waiting for you to text first.")}</h2><Button variant="gradient" size="lg" onClick={() => setOpen(true)}>{t("Mở khóa Intimate", "Unlock Intimate")} <ArrowRight /></Button><p className="ai-disclosure"><Bot /> {t("Nhân vật, hình ảnh và nội dung trong Intimate được tạo bằng AI. Chỉ dành cho người trên 18 tuổi.", "Characters, images and content in Intimate are AI-generated. Adults 18+ only.")}</p></section>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="glass-sheet max-h-[92dvh] overflow-y-auto max-w-lg gap-6 rounded-t-[28px] p-8 sm:rounded-[28px] sm:p-10">
      <button aria-label={t("Đóng", "Close")} onClick={() => setOpen(false)} className="absolute right-5 top-5 grid size-10 place-items-center rounded-full bg-secondary"><X className="size-4" /></button>
      <div className="space-y-2 text-center">
        <span className="intimate-eyebrow">Membership</span>
        <DialogTitle className="text-3xl font-extrabold sm:text-4xl">{t("Mở khóa Intimate", "Unlock Intimate")}</DialogTitle>
        <DialogDescription className="text-base">{t("Một kết nối gần hơn, theo cách của riêng bạn.", "A closer connection, your way.")}</DialogDescription>
      </div>
      <div className="relative overflow-hidden rounded-3xl border border-primary/40 bg-primary/10 p-7 shadow-[0_0_60px_-12px_hsl(var(--primary)/0.45)] sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/25 blur-3xl" />
        <div className="flex items-end justify-center gap-1.5">
          <b className="text-4xl font-extrabold tracking-tight sm:text-5xl">499.000đ</b>
          <small className="pb-1.5 text-base text-muted-foreground">/30 {t("ngày", "days")}</small>
        </div>
        <p className="mt-2 text-center text-sm text-muted-foreground">{t("Chỉ ~17.000đ/ngày — chưa tới một ly cà phê", "Only ~17,000đ/day — less than a coffee")}</p>
        <ul className="mt-6 space-y-3.5">
          {[t("Trò chuyện thoải mái", "Generous chatting"), t("25 phút gọi video", "25 video minutes"), t("Chế độ thân mật", "Intimate mode"), t("Nhật ký", "Journal")].map((line) => <li key={line} className="flex items-center gap-3 text-base"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/20"><Check className="size-3.5 text-primary" /></span>{line}</li>)}
        </ul>
      </div>
      <Button asChild variant="gradient" size="lg" className="h-13 w-full text-base"><Link to="/app/credits">{t("Thanh toán bằng chuyển khoản", "Pay by bank transfer")} <ArrowRight /></Link></Button>
      <p className="text-center text-xs text-muted-foreground">{t("Hủy bất cứ lúc nào. Chỉ dành cho người trên 18 tuổi.", "Cancel anytime. Adults 18+ only.")}</p>
    </DialogContent></Dialog>
  </main>;
}
