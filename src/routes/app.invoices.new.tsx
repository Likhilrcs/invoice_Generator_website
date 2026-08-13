import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useDB, store } from "@/lib/store";
import {
  computeTotals,
  currency,
  STATES,
  GST_RATES,
  UNITS,
  stateName,
  type LineItem,
} from "@/lib/gst";
import { ArrowLeft, Plus, Trash2, Copy } from "lucide-react";
import { useMemo, useState } from "react";

type NewInvoiceSearch = { customerId?: string };

export const Route = createFileRoute("/app/invoices/new")({
  validateSearch: (s: Record<string, unknown>): NewInvoiceSearch => ({
    customerId: typeof s.customerId === "string" ? s.customerId : undefined,
  }),
  component: NewInvoice,
});

const uid = () => Math.random().toString(36).slice(2, 10);
const blankItem = (): LineItem => ({
  id: uid(),
  description: "",
  hsn: "",
  qty: 1,
  unit: "Nos",
  rate: 0,
  discountPct: 0,
  gstRate: 18,
});

function NewInvoice() {
  const db = useDB();
  const nav = useNavigate();
  const { customerId: presetId } = Route.useSearch();

  const [customerId, setCustomerId] = useState<string>(presetId ?? "");
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  );
  const [placeOfSupply, setPlaceOfSupply] = useState("");
  const [isExport, setIsExport] = useState(false);
  const [items, setItems] = useState<LineItem[]>([blankItem()]);
  const [notes, setNotes] = useState("");

  const customer = db.customers.find((c) => c.id === customerId);
  const effectivePOS = placeOfSupply || customer?.stateCode || "";
  const totals = useMemo(
    () =>
      computeTotals(
        items,
        db.settings.stateCode,
        effectivePOS,
        isExport || customer?.type === "Export",
      ),
    [items, db.settings.stateCode, effectivePOS, isExport, customer],
  );

  function updateItem(i: number, patch: Partial<LineItem>) {
    setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function removeItem(i: number) {
    setItems((arr) => arr.filter((_, idx) => idx !== i));
  }
  function duplicateItem(i: number) {
    setItems((arr) => {
      const copy = { ...arr[i], id: uid() };
      const next = [...arr];
      next.splice(i + 1, 0, copy);
      return next;
    });
  }

  async function save(finalize: boolean) {
    if (!customer) {
      alert("Pick a customer");
      return;
    }
    if (items.some((i) => !i.description)) {
      alert("Every line needs a description");
      return;
    }

    try {
      const inv = await store.addInvoice({
        status: finalize ? "Generated" : "Draft",
        customerId: customer.id,
        buyerSnapshot: {
          name: customer.name,
          gstin: customer.gstin,
          stateCode: customer.stateCode,
          billingAddress: customer.billingAddress,
          email: customer.email,
          phone: customer.phone,
        },
        invoiceDate: new Date(invoiceDate).toISOString(),
        dueDate: new Date(dueDate).toISOString(),
        placeOfSupply: effectivePOS,
        items,
        paidAmount: 0,
        isExport: isExport || customer.type === "Export",
        notes,
      });
      nav({ to: "/app/invoices/$id", params: { id: inv.id } });
    } catch {
      alert("Unable to create invoice");
    }
  }

  const activeCustomers = db.customers.filter((c) => !c.isDeleted);

  return (
    <AppShell>
      <Link
        to="/app/invoices"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to invoices
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold">Create invoice</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Live GST preview updates on every keystroke. Number is assigned on save.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Buyer */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Buyer
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Customer *</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2"
                >
                  <option value="">Select customer…</option>
                  {activeCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {stateName(c.stateCode)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Place of supply</label>
                <select
                  value={effectivePOS}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">— Same as customer state —</option>
                  {STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {customer && (
              <div className="mt-4 rounded-lg bg-muted/50 p-4 text-xs text-muted-foreground">
                <div className="font-semibold text-foreground">{customer.name}</div>
                <div>{customer.billingAddress}</div>
                <div className="mt-1">
                  {customer.gstin ? `GSTIN: ${customer.gstin} · ` : ""}
                  {customer.email} · {customer.phone}
                </div>
              </div>
            )}
            <label className="mt-4 inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={isExport || customer?.type === "Export"}
                onChange={(e) => setIsExport(e.target.checked)}
              />
              Treat as Export / SEZ (zero-rated)
            </label>
          </section>

          {/* Order */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Order details
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Invoice date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Due date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Items */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Line items
              </h2>
              <button
                onClick={() => setItems((a) => [...a, blankItem()])}
                className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-3 w-3" /> Add row
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[900px] text-xs">
                <thead className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="pb-2 pr-2">Description</th>
                    <th className="pb-2 pr-2">HSN/SAC</th>
                    <th className="pb-2 pr-2 w-16">Qty</th>
                    <th className="pb-2 pr-2 w-20">Unit</th>
                    <th className="pb-2 pr-2 w-24 text-right">Rate</th>
                    <th className="pb-2 pr-2 w-20 text-right">Disc %</th>
                    <th className="pb-2 pr-2 w-20">GST %</th>
                    <th className="pb-2 pr-2 text-right">Line total</th>
                    <th className="pb-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => {
                    const gross = it.qty * it.rate;
                    const taxable = gross - (gross * it.discountPct) / 100;
                    const line = isExport ? taxable : taxable + (taxable * it.gstRate) / 100;
                    return (
                      <tr key={it.id} className="border-t border-border">
                        <td className="py-2 pr-2">
                          <input
                            className="w-full rounded border border-input bg-background px-2 py-1"
                            value={it.description}
                            onChange={(e) => updateItem(i, { description: e.target.value })}
                            placeholder="e.g. Cotton bedsheets — Queen"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            className="w-24 rounded border border-input bg-background px-2 py-1"
                            value={it.hsn}
                            onChange={(e) => updateItem(i, { hsn: e.target.value })}
                            placeholder="6302"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="number"
                            className="w-full rounded border border-input bg-background px-2 py-1"
                            value={it.qty}
                            onChange={(e) => updateItem(i, { qty: +e.target.value || 0 })}
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            className="w-full rounded border border-input bg-background px-1 py-1"
                            value={it.unit}
                            onChange={(e) => updateItem(i, { unit: e.target.value })}
                          >
                            {UNITS.map((u) => (
                              <option key={u}>{u}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="number"
                            className="w-full rounded border border-input bg-background px-2 py-1 text-right"
                            value={it.rate}
                            onChange={(e) => updateItem(i, { rate: +e.target.value || 0 })}
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="number"
                            className="w-full rounded border border-input bg-background px-2 py-1 text-right"
                            value={it.discountPct}
                            onChange={(e) => updateItem(i, { discountPct: +e.target.value || 0 })}
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            className="w-full rounded border border-input bg-background px-1 py-1"
                            value={it.gstRate}
                            onChange={(e) => updateItem(i, { gstRate: +e.target.value })}
                          >
                            {GST_RATES.map((r) => (
                              <option key={r} value={r}>
                                {r}%
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2 text-right font-medium tabular-nums">
                          {currency(line)}
                        </td>
                        <td className="py-2">
                          <div className="flex gap-1">
                            <button
                              onClick={() => duplicateItem(i)}
                              className="rounded p-1 text-muted-foreground hover:text-foreground"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => removeItem(i)}
                              className="rounded p-1 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Notes
            </h2>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Payment terms, delivery notes…"
              className="mt-3 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </section>
        </div>

        {/* Summary rail */}
        <aside className="lg:sticky lg:top-24 h-fit space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-semibold text-foreground">Live totals</h2>
            <div className="mt-4 space-y-2 text-sm">
              <Row label="Subtotal" value={currency(totals.subTotal)} />
              <Row label="Discount" value={"− " + currency(totals.discountTotal)} />
              <Row label="Taxable value" value={currency(totals.taxableTotal)} bold />
              {isExport || customer?.type === "Export" ? (
                <Row label="GST (Export)" value="0.00" muted />
              ) : totals.intraState ? (
                <>
                  <Row label="CGST" value={currency(totals.cgst)} />
                  <Row label="SGST" value={currency(totals.sgst)} />
                </>
              ) : (
                <Row label="IGST" value={currency(totals.igst)} />
              )}
              <Row label="Round off" value={totals.roundOff.toFixed(2)} muted />
              <div className="mt-3 border-t border-border pt-3">
                <Row label="Grand total" value={currency(totals.grandTotal)} big />
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-muted/60 p-3 text-[11px] text-muted-foreground">
              Seller {stateName(db.settings.stateCode)} → Place of supply{" "}
              {stateName(effectivePOS) || "—"}:{" "}
              <span className="font-semibold text-foreground">
                {isExport || customer?.type === "Export"
                  ? "Export (zero-rated)"
                  : totals.intraState
                    ? "Intra-state (CGST+SGST)"
                    : "Inter-state (IGST)"}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => save(true)}
              className="rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Generate invoice
            </button>
            <button
              onClick={() => save(false)}
              className="rounded-full border border-border bg-card py-3 text-sm font-semibold hover:bg-muted"
            >
              Save as draft
            </button>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

function Row({
  label,
  value,
  bold,
  big,
  muted,
}: {
  label: string;
  value: string;
  bold?: boolean;
  big?: boolean;
  muted?: boolean;
}) {
  return (
    <div className={`flex justify-between ${muted ? "text-muted-foreground" : ""}`}>
      <span>{label}</span>
      <span
        className={`tabular-nums ${bold ? "font-semibold" : ""} ${big ? "text-lg font-display font-semibold" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
