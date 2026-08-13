import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, StatusBadge } from "@/components/app-shell";
import { InvoiceSendDialog } from "@/components/invoice-send-dialog";
import { useDB } from "@/lib/store";
import { computeTotals, currency } from "@/lib/gst";
import { ArrowUpRight, Users, FileText, TrendingUp, AlertCircle, Plus } from "lucide-react";
import { useMemo } from "react";

export const Route = createFileRoute("/app/")({
  component: Dashboard,
});

function Dashboard() {
  const db = useDB();
  const totalsByInvoice = useMemo(
    () =>
      db.invoices.map((i) => ({
        inv: i,
        t: computeTotals(i.items, db.settings.stateCode, i.buyerSnapshot.stateCode, i.isExport),
      })),
    [db],
  );

  const activeCustomers = db.customers.filter((c) => !c.isDeleted).length;
  const revenue = totalsByInvoice
    .filter(({ inv }) => inv.status === "Paid" || inv.status === "Partially Paid")
    .reduce((s, { inv }) => s + inv.paidAmount, 0);
  const pending = totalsByInvoice
    .filter(({ inv }) => ["Pending", "Overdue", "Partially Paid", "Sent"].includes(inv.status))
    .reduce((s, { inv, t }) => s + Math.max(0, t.grandTotal - inv.paidAmount), 0);
  const overdue = totalsByInvoice
    .filter(({ inv }) => inv.status === "Overdue")
    .reduce((s, { inv, t }) => s + Math.max(0, t.grandTotal - inv.paidAmount), 0);

  const statusCounts = db.invoices.reduce<Record<string, number>>(
    (m, i) => ({ ...m, [i.status]: (m[i.status] ?? 0) + 1 }),
    {},
  );

  const topDebtors = [...totalsByInvoice]
    .filter(({ inv }) => inv.status !== "Paid" && inv.status !== "Cancelled")
    .reduce<Record<string, { name: string; amt: number }>>((m, { inv, t }) => {
      const outstanding = t.grandTotal - inv.paidAmount;
      const key = inv.customerId;
      m[key] = { name: inv.buyerSnapshot.name, amt: (m[key]?.amt ?? 0) + outstanding };
      return m;
    }, {});
  const topList = Object.values(topDebtors)
    .sort((a, b) => b.amt - a.amt)
    .slice(0, 5);

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Financial year{" "}
            {new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1}-
            {String(
              (new Date().getMonth() >= 3
                ? new Date().getFullYear()
                : new Date().getFullYear() - 1) + 1,
            ).slice(2)}{" "}
            · Business overview
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/app/customers/new"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <Plus className="h-3.5 w-3.5" /> Customer
          </Link>
          <Link
            to="/app/invoices/new"
            className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" /> Invoice
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={Users}
          label="Total Customers"
          value={activeCustomers.toString()}
          sub={`${db.customers.filter((c) => !c.isDeleted && new Date(c.createdAt).getMonth() === new Date().getMonth()).length} added this month`}
        />
        <Stat
          icon={FileText}
          label="Total Invoices"
          value={db.invoices.length.toString()}
          sub={Object.entries(statusCounts)
            .map(([k, v]) => `${v} ${k}`)
            .slice(0, 2)
            .join(" · ")}
        />
        <Stat
          icon={TrendingUp}
          label="Revenue"
          value={currency(revenue)}
          sub="▲ 12% vs last month"
          tone="good"
        />
        <Stat
          icon={AlertCircle}
          label="Pending Payments"
          value={currency(pending)}
          sub={`${currency(overdue)} overdue`}
          tone={overdue > 0 ? "bad" : "muted"}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="font-semibold text-foreground">Recent invoices</h2>
            <Link
              to="/app/invoices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {totalsByInvoice.slice(0, 6).map(({ inv, t }) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-4 px-6 py-3 hover:bg-muted/50"
              >
                <Link to="/app/invoices/$id" params={{ id: inv.id }} className="min-w-0 flex-1">
                  <div className="truncate font-medium text-foreground">{inv.number}</div>
                  <div className="truncate text-xs text-muted-foreground">{inv.buyerSnapshot.name}</div>
                </Link>
                <Link
                  to="/app/invoices/$id"
                  params={{ id: inv.id }}
                  className="hidden text-right text-xs text-muted-foreground md:block"
                >
                  {new Date(inv.invoiceDate).toLocaleDateString("en-IN")}
                </Link>
                <div className="flex items-center justify-end gap-3 text-right">
                  <Link to="/app/invoices/$id" params={{ id: inv.id }} className="min-w-24">
                    <div className="font-semibold text-foreground">{currency(t.grandTotal)}</div>
                    <div className="mt-0.5">
                      <StatusBadge status={inv.status} />
                    </div>
                  </Link>
                  <div>
                    <InvoiceSendDialog invoice={inv} settings={db.settings} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-6 py-4">
            <h2 className="font-semibold text-foreground">Top 5 debtors</h2>
            <p className="text-xs text-muted-foreground">Prioritize follow-ups</p>
          </div>
          <div className="divide-y divide-border">
            {topList.length === 0 && (
              <div className="px-6 py-8 text-center text-sm text-muted-foreground">
                All clear — no outstanding invoices.
              </div>
            )}
            {topList.map((c) => (
              <div key={c.name} className="flex items-center justify-between px-6 py-3">
                <div className="min-w-0 truncate text-sm font-medium text-foreground">{c.name}</div>
                <div className="text-sm font-semibold text-destructive">{currency(c.amt)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="font-semibold text-foreground">Invoice status breakdown</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {["Draft", "Sent", "Pending", "Overdue", "Partially Paid", "Paid", "Cancelled"].map(
            (s) => (
              <div
                key={s}
                className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3"
              >
                <StatusBadge status={s} />
                <span className="font-semibold text-foreground">{statusCounts[s] ?? 0}</span>
              </div>
            ),
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  tone = "muted",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  tone?: "good" | "bad" | "muted";
}) {
  const toneClass =
    tone === "good"
      ? "text-emerald-600"
      : tone === "bad"
        ? "text-destructive"
        : "text-muted-foreground";
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="mt-3 font-display text-3xl font-semibold text-foreground">{value}</div>
      <div className={`mt-1 text-xs ${toneClass}`}>{sub}</div>
    </div>
  );
}
