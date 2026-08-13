import { Copy, Loader2, Mail, MessageCircle, Send, X } from "lucide-react";
import { useMemo, useState } from "react";
import { computeTotals, currency } from "@/lib/gst";
import { store, type Invoice, type Settings } from "@/lib/store";

type Props = {
  invoice: Invoice;
  settings: Settings;
  triggerClassName?: string;
};

export function InvoiceSendDialog({ invoice, settings, triggerClassName }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const totals = useMemo(
    () =>
      computeTotals(
        invoice.items,
        settings.stateCode,
        invoice.buyerSnapshot.stateCode,
        invoice.isExport,
      ),
    [invoice, settings.stateCode],
  );

  const message = useMemo(() => buildInvoiceMessage(invoice, settings, totals.grandTotal), [
    invoice,
    settings,
    totals.grandTotal,
  ]);

  async function sendEmail() {
    if (!invoice.buyerSnapshot.email) return;
    setSending(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await store.sendInvoice(invoice.id);
      const mode = result.delivery?.send_result?.mode ?? "email";
      setSuccess(
        mode === "outbox"
          ? "Invoice prepared and saved to agent outbox (dev mode). Invoice marked as sent."
          : "Invoice email sent with PDF attachment.",
      );
      setTimeout(() => setOpen(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invoice");
    } finally {
      setSending(false);
    }
  }

  async function sendWhatsApp() {
    const phone = normalizePhone(invoice.buyerSnapshot.phone);
    if (!phone) return;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  async function copyMessage() {
    await navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
          setError(null);
          setSuccess(null);
        }}
        className={
          triggerClassName ??
          "inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        }
      >
        <Send className="h-3.5 w-3.5" /> Send
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-foreground">Send invoice</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {invoice.number} to {invoice.buyerSnapshot.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close send dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 rounded-lg bg-muted/50 p-4 text-xs text-muted-foreground">
              <div className="font-medium text-foreground">{invoice.buyerSnapshot.name}</div>
              <div>{invoice.buyerSnapshot.email || "No email saved"}</div>
              <div>{invoice.buyerSnapshot.phone || "No phone saved"}</div>
              <div className="mt-2 font-semibold text-foreground">
                Amount: {currency(totals.grandTotal)}
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700">
                {success}
              </div>
            )}

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={sendEmail}
                disabled={!invoice.buyerSnapshot.email || sending}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                  Send by email
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {sending ? "Sending…" : "PDF attached"}
                </span>
              </button>
              <button
                type="button"
                onClick={sendWhatsApp}
                disabled={!normalizePhone(invoice.buyerSnapshot.phone) || sending}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" /> Send by WhatsApp
                </span>
                <span className="text-xs font-normal text-muted-foreground">Opens WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={copyMessage}
                disabled={sending}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold hover:bg-muted"
              >
                <span className="inline-flex items-center gap-2">
                  <Copy className="h-4 w-4" /> Copy message
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {copied ? "Copied" : "Use anywhere"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function buildInvoiceMessage(invoice: Invoice, settings: Settings, amount: number) {
  const companyName = settings.companyName || "Bahikhata";
  return [
    `Hello ${invoice.buyerSnapshot.name},`,
    "",
    `Please find invoice ${invoice.number} from ${companyName}.`,
    `Amount: ${currency(amount)}`,
    `Due date: ${new Date(invoice.dueDate).toLocaleDateString("en-IN")}`,
    "",
    "Thank you.",
  ].join("\n");
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}
