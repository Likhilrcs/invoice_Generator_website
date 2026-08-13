import { Copy, Loader2, Mail, MessageCircle, Send, X } from "lucide-react";
import { useMemo, useState } from "react";
import { computeTotals, currency } from "@/lib/gst";
import { store, type Customer, type Invoice, type Settings } from "@/lib/store";

type Props = {
  customer: Customer;
  invoices: Invoice[];
  settings: Settings;
  triggerClassName?: string;
  triggerLabel?: string;
};

export function CustomerInvoicesSendDialog({
  customer,
  invoices,
  settings,
  triggerClassName,
  triggerLabel,
}: Props) {
  const [open, setOpen] = useState(false);
  const [markSent, setMarkSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      invoices.map((invoice) => ({
        invoice,
        total: computeTotals(
          invoice.items,
          settings.stateCode,
          invoice.buyerSnapshot.stateCode,
          invoice.isExport,
        ).grandTotal,
      })),
    [invoices, settings.stateCode],
  );
  const totalAmount = rows.reduce((sum, row) => sum + row.total, 0);
  const totalOutstanding = rows.reduce(
    (sum, row) =>
      sum +
      (row.invoice.status === "Paid" || row.invoice.status === "Cancelled"
        ? 0
        : Math.max(0, row.total - row.invoice.paidAmount)),
    0,
  );
  const message = useMemo(
    () => buildMessage(customer, settings, rows, totalAmount, totalOutstanding),
    [customer, settings, rows, totalAmount, totalOutstanding],
  );
  const canSend = rows.length > 0;

  async function afterSend() {
    if (markSent) {
      await Promise.all(
        rows
          .filter(({ invoice }) => invoice.status === "Draft" || invoice.status === "Generated")
          .map(({ invoice }) => store.markSent(invoice.id)),
      );
    }
    setOpen(false);
  }

  async function sendEmail() {
    if (!customer.email || !canSend) return;
    setSending(true);
    setError(null);
    setSuccess(null);
    try {
      const targets = rows.filter(
        ({ invoice }) => invoice.status !== "Cancelled" && invoice.status !== "Paid",
      );
      for (const { invoice } of targets) {
        await store.sendInvoice(invoice.id);
      }
      setSuccess(`Sent ${targets.length} invoice email${targets.length === 1 ? "" : "s"} with PDF attachments.`);
      setTimeout(() => setOpen(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invoices");
    } finally {
      setSending(false);
    }
  }

  async function sendWhatsApp() {
    const phone = normalizePhone(customer.phone);
    if (!phone || !canSend) return;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    await afterSend();
  }

  async function copyMessage() {
    if (!canSend) return;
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
        }}
        className={
          triggerClassName ??
          "inline-flex items-center gap-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        }
        aria-label={`Send invoices for ${customer.name}`}
      >
        <Send className="h-4 w-4" />
        {triggerLabel ? <span>{triggerLabel}</span> : null}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-foreground">Send invoices</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {rows.length} invoices for {customer.name}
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
              <div className="font-medium text-foreground">{customer.name}</div>
              <div>{customer.email || "No email saved"}</div>
              <div>{customer.phone || "No phone saved"}</div>
              <div className="mt-2 grid gap-1 text-foreground">
                <div>Total billed: {currency(totalAmount)}</div>
                <div>Outstanding: {currency(totalOutstanding)}</div>
              </div>
            </div>

            {!canSend && (
              <div className="mt-4 rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                This customer has no invoices to send.
              </div>
            )}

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

            <label className="mt-4 flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={markSent}
                onChange={(event) => setMarkSent(event.target.checked)}
                disabled={!canSend}
              />
              Mark draft/generated invoices as sent after opening the message
            </label>

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={sendEmail}
                disabled={!customer.email || !canSend || sending}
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
                  {sending ? "Sending…" : "PDF attached per invoice"}
                </span>
              </button>
              <button
                type="button"
                onClick={sendWhatsApp}
                disabled={!normalizePhone(customer.phone) || !canSend}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" /> Send by WhatsApp
                </span>
                <span className="text-xs font-normal text-muted-foreground">All invoices</span>
              </button>
              <button
                type="button"
                onClick={copyMessage}
                disabled={!canSend}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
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

function buildMessage(
  customer: Customer,
  settings: Settings,
  rows: Array<{ invoice: Invoice; total: number }>,
  totalAmount: number,
  totalOutstanding: number,
) {
  const companyName = settings.companyName || "Bahikhata";
  const lines = rows.map(({ invoice, total }) => {
    const balance =
      invoice.status === "Paid" || invoice.status === "Cancelled"
        ? 0
        : Math.max(0, total - invoice.paidAmount);
    return `${invoice.number} | ${new Date(invoice.invoiceDate).toLocaleDateString("en-IN")} | ${invoice.status} | Amount ${currency(total)} | Balance ${currency(balance)}`;
  });

  return [
    `Hello ${customer.name},`,
    "",
    `Please find your invoice summary from ${companyName}.`,
    "",
    ...lines,
    "",
    `Total billed: ${currency(totalAmount)}`,
    `Total outstanding: ${currency(totalOutstanding)}`,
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
