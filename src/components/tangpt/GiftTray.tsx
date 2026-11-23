import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Coins, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { giftsFor, type Gift, type GiftCategory } from "@/lib/call-gifts";
import { getGiftWallet, getReactionAllowance, sendCallGift, sendChatReaction } from "@/lib/call-gifts.functions";
import { REACTIONS, FREE_REACTIONS_PER_DAY } from "@/lib/chat-reactions";
import { createPaymentClaim } from "@/lib/payments.functions";
import { PaymentInstructions } from "./PaymentInstructions";
import { useLang } from "./Language";

type CreditPack = { pack_type: string; name_vi: string; name_en: string; price_vnd: number; credits: number; recommended: boolean };
type Claim = { id: string; order_code: string; amount_vnd: number; status: string };
type TopUpPackType = "credits_50" | "credits_110" | "credits_230" | "credits_600";

export function GiftTray({ companionId, personaGender, onSent, onReaction, suggested, onClose }: {
  companionId: string; personaGender: string; onSent: (gift: Gift) => void; onReaction?: (emoji: string) => void; suggested?: string | null; onClose: () => void;
}) {
  const { t } = useLang();
  const wallet = useServerFn(getGiftWallet);
  const send = useServerFn(sendCallGift);
  const createClaim = useServerFn(createPaymentClaim);
  const [balance, setBalance] = useState<number | null>(null);
  const [view, setView] = useState<"gifts" | "topup">("gifts");
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [claim, setClaim] = useState<Claim | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"all" | GiftCategory>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const allowance = useServerFn(getReactionAllowance);
  const react = useServerFn(sendChatReaction);
  const [freeLeft, setFreeLeft] = useState<number | null>(null);
  const [drag, setDrag] = useState(0);
  const startY = useRef<number | null>(null);
  useEffect(() => { if (onReaction) void allowance().then((a) => setFreeLeft(a.free_left)).catch(() => setFreeLeft(null)); }, [allowance, onReaction]);

  async function sendReaction(emoji: string) {
    if (busy || !onReaction) return;
    if (freeLeft === 0 && balance !== null && balance < 1) { setView("topup"); return; }
    setBusy(true);
    try {
      const result = await react({ data: { companion_id: companionId, emoji } });
      setBalance(result.balance); setFreeLeft(result.free_left);
      if (result.ok) onReaction(emoji); else setView("topup");
    } catch { toast.error(t("Chưa gửi được, thử lại nhé.", "Couldn't send, try again.")); }
    finally { setBusy(false); }
  }
  const gifts = giftsFor(personaGender).filter((gift) => tab === "all" || gift.category === tab);
  const tabs: ["all" | GiftCategory, string][] = [["all", t("Tất cả", "All")], ["romantic", t("Lãng mạn", "Romantic")], ["playful", t("Tinh nghịch", "Playful")], ["special", t("Đặc biệt", "Special")]];

  useEffect(() => { void wallet().then((w) => setBalance(w.balance)).catch(() => setBalance(0)); }, [wallet]);

  useEffect(() => {
    if (view !== "topup" || packs.length) return;
    void supabase.from("credit_packs").select("pack_type,name_vi,name_en,price_vnd,credits,recommended").not("credits", "is", null).order("sort_order")
      .then(({ data }) => setPacks((data as CreditPack[]) ?? []));
  }, [view, packs.length]);

  useEffect(() => {
    if (!claim || claim.status === "confirmed") return;
    const timer = window.setInterval(() => {
      void supabase.from("payment_claims").select("id,order_code,amount_vnd,status").eq("id", claim.id).maybeSingle().then(async ({ data }) => {
        if (data?.status !== "confirmed") return;
        setClaim(data); const w = await wallet(); setBalance(w.balance); setView("gifts");
        toast.success(t("Đã nạp xu quà", "Gift credits added"));
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [claim, wallet, t]);

  async function give(gift: Gift) {
    if (busy) return;
    if (balance !== null && balance < gift.credits) { setView("topup"); return; }
    setBusy(true);
    try {
      const result = await send({ data: { companion_id: companionId, gift_id: gift.id } });
      setBalance(result.balance);
      if (result.ok) onSent(gift); else setView("topup");
    } catch { toast.error(t("Chưa gửi được quà, thử lại nhé.", "Couldn't send the gift, try again.")); }
    finally { setBusy(false); }
  }

  async function buy(pack: CreditPack) {
    if (busy) return;
    setBusy(true);
    try { setClaim(await createClaim({ data: { pack_type: pack.pack_type as TopUpPackType } }) as Claim); }
    catch { toast.error(t("Vui lòng thử lại.", "Please try again.")); }
    finally { setBusy(false); }
  }

  return <div className="gift-tray glass-sheet" role="dialog" aria-label={t("Tặng quà", "Send a gift")}
    style={drag > 0 ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}>
    <div className="gift-drag" aria-hidden
      onPointerDown={(e) => { startY.current = e.clientY; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (startY.current !== null) setDrag(Math.max(0, e.clientY - startY.current)); }}
      onPointerUp={() => { const d = drag; startY.current = null; setDrag(0); if (d > 90) onClose(); }}
      onPointerCancel={() => { startY.current = null; setDrag(0); }}><span /></div>
    <header className="gift-tray-head">
      {view === "topup" ? <Button variant="ghost" size="icon" onClick={() => { setView("gifts"); setClaim(null); }} aria-label={t("Quay lại", "Back")}><ArrowLeft /></Button> : <span />}
      <strong>{view === "gifts" ? t("Tặng quà", "Send a gift") : t("Nạp xu quà", "Top up gift credits")}</strong>
      <Button variant="ghost" size="icon" onClick={onClose} aria-label={t("Đóng", "Close")}><X /></Button>
    </header>
    <div className="gift-balance"><Coins className="size-4" />{balance ?? "…"} {t("xu", "credits")}
      {view === "gifts" && <button type="button" onClick={() => setView("topup")}>{t("Nạp thêm", "Top up")}</button>}
    </div>
    {view === "gifts" && onReaction && <section className="reaction-strip" aria-label={t("Thả cảm xúc", "Quick reactions")}>
      <div className="reaction-strip-head"><b>{t("Thả cảm xúc", "Quick reactions")}</b>
        <small>{freeLeft === null ? "" : freeLeft > 0 ? t(`Còn ${freeLeft}/${FREE_REACTIONS_PER_DAY} miễn phí hôm nay`, `${freeLeft}/${FREE_REACTIONS_PER_DAY} free left today`) : t("Hết lượt miễn phí · 1 xu/lần", "Free used up · 1 credit each")}</small></div>
      <div className="reaction-row">
        {REACTIONS.map((emoji) => <button key={emoji} type="button" disabled={busy} className={suggested === emoji ? "reaction-btn reaction-btn-on" : "reaction-btn"} aria-label={emoji} onClick={() => void sendReaction(emoji)}>{emoji}</button>)}
      </div>
    </section>}
    {view === "gifts" && <div className="gift-tabs" role="tablist">
      {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>)}
    </div>}
    {view === "gifts" && <div className="gift-grid">
      {gifts.map((gift) => {
        const on = picked === gift.id;
        return <div key={gift.id} className={`gift-item${on ? " gift-item-on" : ""}`}>
          <button type="button" className="gift-pick" aria-label={t(...gift.name)} aria-pressed={on} onClick={() => setPicked(on ? null : gift.id)}>
            <span className="gift-emoji">{gift.emoji}</span>
            <span className="gift-name">{t(...gift.name)}</span>
          </button>
          {on
            ? <button type="button" className="gift-send" disabled={busy} onClick={() => void give(gift)}>{t("Tặng", "Send")} <Coins className="size-3" />{gift.credits}</button>
            : <span className="gift-price"><Coins className="size-3" />{gift.credits}</span>}
        </div>;
      })}
    </div>}
    {view === "topup" && !claim && <div className="gift-packs">
      <p className="text-sm text-muted-foreground">{t("Cuộc gọi vẫn tiếp tục trong lúc bạn nạp.", "Your call keeps going while you top up.")}</p>
      {packs.map((pack) => <button key={pack.pack_type} type="button" disabled={busy} className={`gift-pack${pack.recommended ? " gift-pack-best" : ""}`} onClick={() => void buy(pack)}>
        <span><Coins className="size-4" />{pack.credits} {t("xu", "credits")}</span>
        <b>{pack.price_vnd.toLocaleString("vi-VN")}đ</b>
      </button>)}
    </div>}
    {view === "topup" && claim && <div className="gift-claim"><PaymentInstructions orderCode={claim.order_code} amount={claim.amount_vnd} /></div>}
  </div>;
}
