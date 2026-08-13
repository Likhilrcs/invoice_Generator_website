import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { CustomerInvoicesSendDialog } from "@/components/customer-invoices-send-dialog";
import { useDB, store } from "@/lib/store";
import { computeTotals, currency, stateName } from "@/lib/gst";
import { Plus, Search, Trash2, Eye } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/customers/")({
  component: CustomersPage,
});

function CustomersPage() {
  const db = useDB();
  const [q, setQ] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);

  const rows = useMemo(() => {
    return db.customers
      .filter((c) => (showDeleted ? true : !c.isDeleted))
      .filter((c) =>
        q
          ? (c.name + " " + (c.gstin ?? "") + " " + c.email).toLowerCase().includes(q.toLowerCase())
          : true,
      )
      .map((c) => {
        const invs = db.invoices.filter((i) => i.customerId === c.id);
        const totals = invs.map((i) => ({
          inv: i,
          t: computeTotals(i.items, db.settings.stateCode, i.buyerSnapshot.stateCode, i.isExport),
        }));
        const outstanding = totals
          .filter(({ inv }) => inv.status !== "Paid" && inv.status !== "Cancelled")
          .reduce((s, { inv, t }) => s + (t.grandTotal - inv.paidAmount), 0);
        const billed = totals.reduce((s, { t }) => s + t.grandTotal, 0);
        return { c, invs, count: invs.length, outstanding, billed };
      });
  }, [db, q, showDeleted]);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length} of {db.customers.length} shown
          </p>
        </div>
        <Link
          to="/app/customers/new"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Add customer
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, GSTIN, email…"
            className="w-full rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm outline-none ring-ring focus:ring-2"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(e) => setShowDeleted(e.target.checked)}
          />{" "}
          Show deleted
        </label>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">GSTIN</th>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Invoices</th>
              <th className="px-4 py-3 text-right">Outstanding</th>
              <th className="px-4 py-3 text-right">Billed</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ c, invs, count, outstanding, billed }) => (
              <tr key={c.id} className={c.isDeleted ? "opacity-50" : ""}>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.email}</div>
                </td>
                <td className="px-4 py-3 text-xs">{c.gstin ?? "—"}</td>
                <td className="px-4 py-3 text-xs">{stateName(c.stateCode)}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                    {c.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{count}</td>
                <td className="px-4 py-3 text-right tabular-nums text-destructive">
                  {outstanding > 0 ? currency(outstanding) : "—"}
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-medium">
                  {currency(billed)}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <CustomerInvoicesSendDialog
                      customer={c}
                      invoices={invs}
                      settings={db.settings}
                    />
                    <Link
                      to="/app/customers/$id"
                      params={{ id: c.id }}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    {!c.isDeleted && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete ${c.name}? Invoices will be preserved.`))
                            store.softDeleteCustomer(c.id);
                        }}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No customers match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
