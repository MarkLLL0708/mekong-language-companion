import { createFileRoute } from "@tanstack/react-router";
import { AdminGate } from "@/components/tangpt/admin/AdminGate";
import { PaymentsPanel } from "@/components/tangpt/admin/PaymentsPanel";

export const Route = createFileRoute("/app/admin/payments")({
  component: () => <AdminGate><PaymentsPanel /></AdminGate>,
  head: () => ({ meta: [
    { title: "Thanh toán ngân hàng — TánGPT Admin" },
    { name: "description", content: "Đối chiếu giao dịch ngân hàng và xác nhận gói TánGPT." },
    { property: "og:title", content: "Thanh toán ngân hàng — TánGPT Admin" },
    { property: "og:description", content: "Quản lý xác nhận thanh toán và giao dịch cần đối chiếu." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});