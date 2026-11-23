import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import fallbackQr from "@/assets/vietinbank-qr.svg";
import { useLang } from "./Language";

const BANK_ID = "ICB"; // VietinBank
const ACCOUNT_NO = "101888586345";
const ACCOUNT_NAME = "LEOW YOKE YEE MARK";

/** Bank transfer instructions for one pending order (shared by pass checkout and gift top-up). */
export function PaymentInstructions({ orderCode, amount }: { orderCode: string; amount: number }) {
  const { t } = useLang();
  const [qrFailed, setQrFailed] = useState(false);
  // Dynamic VietQR with the exact amount and order code embedded, so scanning prefills both.
  const qrUrl = `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(ACCOUNT_NAME)}`;
  const rows = [[t("Ngân hàng", "Bank"), "VietinBank"], [t("Số tài khoản", "Account number"), ACCOUNT_NO], [t("Chủ tài khoản", "Account holder"), ACCOUNT_NAME], [t("Số tiền", "Amount"), String(amount)], [t("Nội dung", "Transfer note"), orderCode]] as const;
  return <>
    <span className="inline-flex w-fit items-center rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{t("Đang chờ thanh toán", "Pending payment")} · {orderCode}</span>
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>{t("Quét mã QR hoặc chuyển khoản tới tài khoản bên dưới.", "Scan the QR code or transfer to the account below.")}</li>
      <li>{t("Nhập đúng số tiền — không làm tròn.", "Enter the exact amount — do not round.")}</li>
      <li>{t("Ghi đúng mã đơn vào nội dung chuyển khoản.", "Put the exact order code in the transfer note.")}</li>
      <li>{t("Giữ trang này mở — trạng thái sẽ tự cập nhật khi được xác nhận.", "Keep this page open — the status updates once confirmed.")}</li>
    </ol>
    <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><span className="pay-pulse" aria-hidden />{t("Đang tự kiểm tra giao dịch mỗi 5 giây…", "Checking for your transfer every 5 seconds…")}</p>
    <img src={qrFailed ? fallbackQr : qrUrl} onError={() => setQrFailed(true)} alt={t("Mã VietQR thanh toán VietinBank", "VietinBank VietQR payment code")} className="mx-auto w-full max-w-[240px] rounded-2xl" />
    <div className="space-y-2 text-sm">
      {rows.map(([label, value]) =>
        <div key={label} className="flex flex-wrap items-center justify-between gap-2"><span className="text-muted-foreground">{label}</span><Button type="button" variant="ghost" className="h-auto max-w-full whitespace-normal break-all px-1 text-right font-semibold" onClick={() => { void navigator.clipboard.writeText(value).then(() => toast.success(t("Đã sao chép", "Copied"))).catch(() => toast.error(t("Không thể sao chép", "Unable to copy"))); }}>{value} <Copy className="size-3.5 shrink-0 opacity-60" /></Button></div>)}
    </div>
  </>;
}
