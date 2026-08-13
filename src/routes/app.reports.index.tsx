import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useDB } from "@/lib/store";
import { computeTotals, currency } from "@/lib/gst";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/reports/")({
  component: ReportsPage,
});

function ReportsPage() {
  const db = useDB();
  const [tab, setTab] = useState<"sales" | "gst" | "customers">("sales");

  const monthly = useMemo(() => {
    const map = new Map<string, { taxable: number; tax: number; total: number; count: number }>();
    for (const inv of db.invoices) {
      if (inv.status === "Cancelled") continue;
      const d = new Date(inv.invoiceDate);
      const key = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      const t = computeTotals(
        inv.items,
        db.settings.stateCode,
        inv.buyerSnapshot.stateCode,
        inv.isExport,
      );
      const row = map.get(key) ?? { taxable: 0, tax: 0, total: 0, count: 0 };
      row.taxable += t.taxableTotal;
      row.tax += t.cgst + t.sgst + t.igst;
      row.total += t.grandTotal;
      row.count += 1;
      map.set(key, row);
    }
    return Array.from(map.entries()).map(([k, v]) => ({ month: k, ...v }));
  }, [db]);

  const gstSummary = useMemo(() => {
    let cgst = 0,
      sgst = 0,
      igst = 0,
      exportSales = 0,
      taxable = 0;
    for (const inv of db.invoices) {
      if (inv.status === "Cancelled") continue;
      const t = computeTotals(
        inv.items,
        db.settings.stateCode,
        inv.buyerSnapshot.stateCode,
        inv.isExport,
      );
      cgst += t.cgst;
      sgst += t.sgst;
      igst += t.igst;
      taxable += t.taxableTotal;
      if (inv.isExport) exportSales += t.taxableTotal;
    }
    return { cgst, sgst, igst, exportSales, taxable };
  }, [db]);

  const customerReport = useMemo(() => {
    return db.customers
      .filter((c) => !c.isDeleted)
      .map((c) => {
        const invs = db.invoices.filter((i) => i.customerId === c.id && i.status !== "Cancelled");
        const totals = invs.map((i) => ({
          inv: i,
          t: computeTotals(i.items, db.settings.stateCode, i.buyerSnapshot.stateCode, i.isExport),
        }));
        const billed = totals.reduce((s, { t }) => s + t.grandTotal, 0);
        const outstanding = totals
          .filter(({ inv }) => inv.status !== "Paid")
          .reduce((s, { inv, t }) => s + (t.grandTotal - inv.paidAmount), 0);
        return { name: c.name, count: invs.length, billed, outstanding };
      })
      .sort((a, b) => b.billed - a.billed);
  }, [db]);

  const maxMonthly = Math.max(1, ...monthly.map((m) => m.total));

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sales, GST liability, and customer performance.
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:bg-muted">
          <Download className="h-4 w-4" /> Export .xlsx
        </button>
      </div>

      <div className="mb-4 flex gap-1">
        {(["sales", "gst", "customers"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${tab === k ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground hover:text-foreground"}`}
          >
            {k === "gst" ? "GST summary" : k === "sales" ? "Monthly sales" : "Customer performance"}
          </button>
        ))}
      </div>

      {tab === "sales" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h3 className="font-semibold text-foreground">Revenue by month</h3>
            <div className="mt-6 flex items-end gap-3">
              {monthly.length === 0 && (
                <p className="text-sm text-muted-foreground">No data yet.</p>
              )}
              {monthly.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full rounded-t-lg bg-primary"
                    style={{ height: `${(m.total / maxMonthly) * 200}px` }}
                    title={currency(m.total)}
                  />
                  <div className="text-[10px] text-muted-foreground">{m.month}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3 text-right">Invoices</th>
                  <th className="px-4 py-3 text-right">Taxable value</th>
                  <th className="px-4 py-3 text-right">GST</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {monthly.map((m) => (
                  <tr key={m.month}>
                    <td className="px-4 py-3 font-medium">{m.month}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{m.count}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{currency(m.taxable)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{currency(m.tax)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">
                      {currency(m.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "gst" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <SumCard label="Taxable value" value={currency(gstSummary.taxable)} />
          <SumCard label="CGST collected" value={currency(gstSummary.cgst)} />
          <SumCard label="SGST collected" value={currency(gstSummary.sgst)} />
          <SumCard label="IGST collected" value={currency(gstSummary.igst)} />
          <SumCard label="Export (zero-rated) sales" value={currency(gstSummary.exportSales)} />
          <SumCard
            label="Total GST liability"
            value={currency(gstSummary.cgst + gstSummary.sgst + gstSummary.igst)}
            tone="primary"
          />
        </div>
      )}

      {tab === "customers" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Invoices</th>
                <th className="px-4 py-3 text-right">Billed</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customerReport.map((c) => (
                <tr key={c.name}>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.count}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{currency(c.billed)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-destructive">
                    {c.outstanding > 0 ? currency(c.outstanding) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}

function SumCard({ label, value, tone }: { label: string; value: string; tone?: "primary" }) {
  return (
    <div
      className={`rounded-2xl border p-6 ${tone === "primary" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
    >
      <div
        className={`text-xs font-medium uppercase tracking-wider ${tone === "primary" ? "text-primary-foreground/70" : "text-muted-foreground"}`}
      >
        {label}
      </div>
      <div className="mt-3 font-display text-2xl font-semibold">{value}</div>
    </div>
  );
}
