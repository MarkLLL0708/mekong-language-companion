import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmPaymentClaim, listPaymentClaims } from "@/lib/payments.functions";
import { useLang } from "../Language";

type Payments = Awaited<ReturnType<typeof listPaymentClaims>>;
export function PaymentsPanel() {
  const { t } = useLang();
  const list = useServerFn(listPaymentClaims), confirm = useServerFn(confirmPaymentClaim);
  const [rows, setRows] = useState<Payments | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  async function refresh() {
    try { setRows(await list()); setError(false); } catch { setError(true); }
  }
  useEffect(() => { void refresh(); }, []);
  async function approve(id: string) {
    if (busy) return;
    setBusy(true);
    try {
      await confirm({ data: { claim_id: id, note: notes[id] ?? "" } });
      toast.success(t("Đã xác nhận thanh toán", "Payment confirmed"));
      await refresh();
    } catch { toast.error(t("Không thể xác nhận. Kiểm tra quyền và ghi chú.", "Unable to confirm. Check your permissions and review note.")); }
    finally { setBusy(false); }
  }
  return <section className="tab-page space-y-6">
    <div className="row-title"><h1 className="text-2xl font-bold">{t("Thanh toán", "Payments")}</h1><Button variant="outline" onClick={() => void refresh()}>{t("Làm mới", "Refresh")}</Button></div>
    {error && <p role="alert">{t("Không thể tải thanh toán.", "Unable to load payments.")}</p>}
    {!rows && !error && <p>{t("Đang tải…", "Loading…")}</p>}
    <h2 className="text-lg font-bold">{t("Yêu cầu thanh toán", "Payment claims")}</h2>
    {rows?.claims.length === 0 && <p className="text-muted-foreground">{t("Chưa có yêu cầu.", "No claims yet.")}</p>}
    {rows?.claims.map(c => <article key={c.id} className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex flex-wrap justify-between gap-2"><strong className="break-all">{c.order_code}</strong><span>{c.amount_vnd.toLocaleString("vi-VN")}đ · {c.pack_type}</span></div>
      <p className="break-all text-sm text-muted-foreground">{t("Tài khoản", "User")}: {c.user_id}</p>
      <p className="text-sm">{c.status === "confirmed" ? t("Đã xác nhận", "Confirmed") : t("Chờ xác nhận", "Pending")} {c.confirmation_source && `· ${c.confirmation_source}`}</p>
      {c.status === "pending" && <div className="flex flex-col gap-2 sm:flex-row">
        <Input aria-label={t(`Ghi chú ${c.order_code}`, `Review note ${c.order_code}`)} placeholder={t("Ghi chú đối chiếu ngân hàng", "Bank verification note")} maxLength={500} value={notes[c.id] ?? ""} onChange={e => setNotes(n => ({ ...n, [c.id]: e.target.value }))} />
        <Button disabled={busy || (notes[c.id] ?? "").trim().length < 3} onClick={() => void approve(c.id)}>{t("Xác nhận", "Confirm")}</Button>
      </div>}
    </article>)}
    <h2 className="text-lg font-bold">{t("Giao dịch cần đối chiếu", "Transactions for review")}</h2>
    {rows?.transactions.filter(tx => tx.status === "review").length === 0 && <p className="text-muted-foreground">{t("Không có giao dịch cần đối chiếu.", "No transactions awaiting review.")}</p>}
    {rows?.transactions.filter(tx => tx.status === "review").map(tx => <article key={tx.id} className="space-y-2 rounded-lg border border-border p-4">
      <strong>{tx.provider} · {tx.transaction_id} · {tx.amount_vnd.toLocaleString("vi-VN")}đ</strong>
      <p className="break-words">{tx.content}</p><p className="text-sm text-muted-foreground">{tx.reason} · {tx.received_at}</p>
    </article>)}
  </section>;
}