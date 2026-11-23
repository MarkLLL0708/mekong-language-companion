import { pricePerDay } from "@/lib/reaction-burst";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Coins, Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { creditsToVnd } from "@/lib/plan-billing";
import { VIDEO_CREDIT_COST_PER_MINUTE } from "@/lib/tangpt-config";
import { useLang } from "./Language";
import { PaymentInstructions } from "./PaymentInstructions";
import { getGiftWallet } from "@/lib/call-gifts.functions";
import { createPaymentClaim } from "@/lib/payments.functions";

type Pack = {
  pack_type: string; name_vi: string; name_en: string; price_vnd: number; duration_days: number;
  description_vi: string; description_en: string; recommended: boolean; sort_order: number; credits: number | null;
};

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

export function CreditsPage() {
  const { t } = useLang();
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [selected, setSelected] = useState<Pack | null>(null);
  const createClaim = useServerFn(createPaymentClaim);
  const [claim, setClaim] = useState<Awaited<ReturnType<typeof createPaymentClaim>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const wallet = useServerFn(getGiftWallet);
  const [balance, setBalance] = useState<number | null>(null);
  useEffect(() => { void wallet().then((w) => setBalance(w.balance)).catch(() => setBalance(null)); }, [wallet]);

  useEffect(() => {
    void supabase.from("credit_packs").select("*").order("sort_order").then(({ data, error }) => { setLoadError(Boolean(error)); setPacks((data as Pack[]) ?? []); });
  }, []);

  useEffect(() => {
    if (!claim || claim.status === "confirmed") return;
    const timer = window.setInterval(() => {
      void supabase.from("payment_claims").select("*").eq("id", claim.id).maybeSingle().then(({ data }) => {
        if (data?.status === "confirmed") {
          setClaim(data);
          if (data.credits) void wallet().then((w) => setBalance(w.balance));
          toast.success(data.credits ? t("Đã nạp xu quà", "Gift credits added") : t("Gói đã được kích hoạt", "Your pass is active"));
        }
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [claim?.id, claim?.status, t, wallet]);

  async function choose(pack: Pack) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await createClaim({ data: { pack_type: pack.pack_type as "video_pass" } });
      setClaim(result); setSelected(pack);
    } catch { toast.error(t("Vui lòng đăng nhập và thử lại.", "Please sign in and try again.")); }
    finally { setBusy(false); }
  }

  const overage = vnd(creditsToVnd(VIDEO_CREDIT_COST_PER_MINUTE));

  return <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6">
    <header className="space-y-2 text-center">
      <h1 className="text-3xl font-extrabold">{t("Chọn gói của bạn", "Choose your pass")}</h1>
      <p className="text-muted-foreground">{t(`Gọi vượt số phút đi kèm: ${overage}/phút.`, `Calls beyond included minutes: ${overage}/minute.`)}</p>
    </header>
    {loadError && <p role="alert">{t("Không thể tải gói. Vui lòng thử lại.", "Unable to load passes. Please try again.")}</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      {(packs ?? []).filter((pack) => !pack.credits).map((pack) => {
        const bullets = t(pack.description_vi, pack.description_en).split("+").map((s) => s.trim()).filter(Boolean);
        return <article key={pack.pack_type} className={`glass-sheet flex flex-col gap-4 rounded-[24px] border p-6 ${pack.recommended ? "border-primary bg-primary/10" : "border-border"}`}>
          {pack.recommended && <span className="inline-flex w-fit items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground"><Crown className="size-3.5" />{t("Đáng giá nhất", "Best value")}</span>}
          <h2 className="text-xl font-extrabold">{t(pack.name_vi, pack.name_en)}</h2>
          <p className="text-3xl font-extrabold">{vnd(pack.price_vnd)}<span className="text-base font-medium text-muted-foreground"> / {pack.duration_days} {t("ngày", "days")}</span></p>
          <p className="-mt-3 text-sm text-muted-foreground">{t(`Chỉ ~${vnd(pricePerDay(pack.price_vnd, pack.duration_days))}/ngày — chưa tới một ly cà phê`, `Only ~${vnd(pricePerDay(pack.price_vnd, pack.duration_days))}/day — less than a coffee`)}</p>
          <ul className="flex-1 space-y-2">{bullets.map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{b}</li>)}</ul>
          <Button disabled={busy} variant={pack.recommended ? "gradient" : "outline"} size="lg" onClick={() => void choose(pack)}>{t("Chọn gói này", "Choose this pass")}</Button>
        </article>;
      })}
    </div>
    <section className="space-y-3 pt-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div><h2 className="text-2xl font-extrabold">{t("Xu tặng quà", "Gift credits")}</h2>
          <p className="text-sm text-muted-foreground">{t("Nạp trước, dùng để tặng quà trong cuộc gọi và trò chuyện.", "Top up first, then send gifts during calls and chats.")}</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm font-bold"><Coins className="size-4 text-primary" />{balance ?? "…"} {t("xu", "credits")}</span>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(packs ?? []).filter((pack) => pack.credits).map((pack) => <button key={pack.pack_type} type="button" disabled={busy} onClick={() => void choose(pack)}
          className={`glass-sheet flex flex-col items-center gap-1 rounded-[20px] border p-4 text-center ${pack.recommended ? "border-primary bg-primary/10" : "border-border"}`}>
          <Coins className="size-6 text-primary" />
          <strong className="text-xl">{pack.credits}</strong>
          <span className="text-xs text-muted-foreground">{t(pack.description_vi, pack.description_en)}</span>
          <span className="mt-1 font-extrabold">{vnd(pack.price_vnd)}</span>
        </button>)}
      </div>
    </section>
    <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}><DialogContent className="glass-sheet max-h-[92dvh] max-w-md overflow-y-auto rounded-[24px]">
      {selected && claim && <>
        <DialogTitle className="text-2xl font-extrabold">{t(selected.name_vi, selected.name_en)} — {vnd(claim.amount_vnd)}</DialogTitle>
        <DialogDescription>{claim.status === "confirmed" ? (claim.credits ? t("Xu đã được cộng vào ví của bạn.", "Credits were added to your balance.") : t("Gói của bạn đã được kích hoạt.", "Your pass is now active.")) : t("Đơn của bạn đang chờ thanh toán. Gói được kích hoạt sau khi chúng tôi kiểm tra và xác nhận chuyển khoản.", "Your order is awaiting payment. Your pass is activated after we review and confirm your transfer.")}</DialogDescription>
        {claim.status !== "confirmed" && <PaymentInstructions orderCode={claim.order_code} amount={claim.amount_vnd} />}
      </>}
    </DialogContent></Dialog>
  </div>;
}
