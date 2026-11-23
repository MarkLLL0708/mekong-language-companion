import { createFileRoute } from "@tanstack/react-router";
import { handleSePayNotification } from "@/lib/bank-webhook";

// SePay bank-account webhook (API Key auth). Disabled unless BANK_WEBHOOK_ENABLED=true; manual approval stays the default.
export const Route = createFileRoute("/api/public/bank-transfer")({
  server: { handlers: {
    POST: async ({ request }) => handleSePayNotification(request, {
      enabled: process.env["BANK_WEBHOOK_ENABLED"],
      provider: process.env["BANK_WEBHOOK_PROVIDER"],
      token: process.env["BANK_WEBHOOK_TOKEN"],
    }, async (transaction) => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.rpc("process_bank_transaction", {
        _provider: "sepay", _transaction_id: String(transaction.id),
        _account_number: transaction.accountNumber, _amount_vnd: transaction.transferAmount,
        _content: transaction.content, _direction: transaction.transferType,
      });
      if (error) { console.error("bank_transaction_processing_failed", error.code); throw new Error("processing_failed"); }
    }),
  } },
});
