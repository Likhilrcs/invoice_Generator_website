import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, StatusBadge } from "@/components/app-shell";
import { InvoiceSendDialog } from "@/components/invoice-send-dialog";
import { useDB } from "@/lib/store";
import { computeTotals, currency } from "@/lib/gst";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/invoices/")({
  component: InvoicesPage,
});

const STATUSES = [
  "All",
  "Draft",
  "Generated",
  "Sent",
  "Pending",
  "Overdue",
  "Partially Paid",
  "Paid",
  "Cancelled",
] as const;

function InvoicesPage() {
  const db = useDB();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("All");

  const rows = useMemo(() => {
    return db.invoices
      .filter((i) => (status === "All" ? true : i.status === status))
      .filter((i) =>
        q ? (i.number + " " + i.buyerSnapshot.name).toLowerCase().includes(q.toLowerCase()) : true,
      )
      .map((i) => ({
        inv: i,
        t: computeTotals(i.items, db.settings.stateCode, i.buyerSnapshot.stateCode, i.isExport),
      }));
  }, [db, q, status]);

  const totalValue = rows.reduce((s, { t }) => s + t.grandTotal, 0);
  const totalOutstanding = rows.reduce(
    (s, { inv, t }) =>
      s + (inv.status === "Paid" || inv.status === "Cancelled" ? 0 : t.grandTotal - inv.paidAmount),
    0,
  );

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Invoices</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length} invoices · {currency(totalValue)} total · {currency(totalOutstanding)}{" "}
            outstanding
          </p>
        </div>
        <Link
          to="/app/invoices/new"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> New invoice
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search invoice number or customer…"
            className="w-full rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm outline-none ring-ring focus:ring-2"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${status === s ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground hover:text-foreground"}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Due</th>
              <th className="px-4 py-3">GST</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Balance</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Send</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ inv, t }) => (
              <tr
                key={inv.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => {
                  window.location.href = `/app/invoices/${inv.id}`;
                }}
              >
                <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                  {inv.number}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium">{inv.buyerSnapshot.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {inv.buyerSnapshot.gstin ?? "Unregistered"}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  {new Date(inv.invoiceDate).toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-3 text-xs">
                  {new Date(inv.dueDate).toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-3 text-xs">
                  {inv.isExport ? "Export 0%" : t.intraState ? "CGST+SGST" : "IGST"}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {currency(t.grandTotal)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-destructive">
                  {inv.status === "Paid" || inv.status === "Cancelled"
                    ? "—"
                    : currency(t.grandTotal - inv.paidAmount)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={inv.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <InvoiceSendDialog invoice={inv} settings={db.settings} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No invoices match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
