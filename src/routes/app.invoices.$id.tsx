import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell, StatusBadge } from "@/components/app-shell";
import { useDB, store, type InvoiceStatus } from "@/lib/store";
import { computeTotals, currency, stateName, STATES } from "@/lib/gst";
import { ArrowLeft, Send, Download, Printer, XCircle, Wallet, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/app/invoices/$id")({
  component: InvoiceDetail,
});

function InvoiceDetail() {
  const { id } = Route.useParams();
  const db = useDB();
  const nav = useNavigate();
  const inv = db.invoices.find((x) => x.id === id);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [editingInvoice, setEditingInvoice] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    status: "Draft" as string,
    dueDate: "",
    placeOfSupply: "",
    notes: "",
  });

  if (!inv)
    return (
      <AppShell>
        <p>Invoice not found.</p>
      </AppShell>
    );
  const t = computeTotals(
    inv.items,
    db.settings.stateCode,
    inv.buyerSnapshot.stateCode,
    inv.isExport,
  );
  const balance = Math.max(0, t.grandTotal - inv.paidAmount);
  const s = db.settings;

  async function onSaveInvoice(e: React.FormEvent) {
    e.preventDefault();
    await store.updateInvoice(id, {
      status: invoiceForm.status as InvoiceStatus,
      dueDate: new Date(invoiceForm.dueDate).toISOString(),
      placeOfSupply: invoiceForm.placeOfSupply,
      notes: invoiceForm.notes.trim() || undefined,
    });
    setEditingInvoice(false);
  }

  const hsnSummary = Object.values(
    inv.items.reduce<
      Record<string, { hsn: string; taxable: number; cgst: number; sgst: number; igst: number }>
    >((m, it) => {
      const gross = it.qty * it.rate;
      const taxable = gross - (gross * it.discountPct) / 100;
      const gst = inv.isExport ? 0 : (taxable * it.gstRate) / 100;
      const row = m[it.hsn] ?? { hsn: it.hsn || "—", taxable: 0, cgst: 0, sgst: 0, igst: 0 };
      row.taxable += taxable;
      if (t.intraState) {
        row.cgst += gst / 2;
        row.sgst += gst / 2;
      } else {
        row.igst += gst;
      }
      m[it.hsn] = row;
      return m;
    }, {}),
  );

  return (
    <AppShell>
      <div className="print:hidden">
        <Link
          to="/app/invoices"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to invoices
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl font-semibold">{inv.number}</h1>
              <StatusBadge status={inv.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Issued {new Date(inv.invoiceDate).toLocaleDateString("en-IN")} · Due{" "}
              {new Date(inv.dueDate).toLocaleDateString("en-IN")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setInvoiceForm({
                  status: inv.status,
                  dueDate: inv.dueDate.slice(0, 10),
                  placeOfSupply: inv.placeOfSupply,
                  notes: inv.notes ?? "",
                });
                setEditingInvoice(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:bg-muted"
            >
              <Pencil className="h-4 w-4" /> Edit
            </button>
            {inv.status !== "Cancelled" && balance > 0 && (
              <button
                onClick={() => {
                  setPayAmount(balance);
                  setPayOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90"
              >
                <Wallet className="h-4 w-4" /> Record payment
              </button>
            )}
            {inv.status !== "Cancelled" &&
              (inv.status === "Draft" || inv.status === "Generated") && (
                <button
                  onClick={() => store.markSent(inv.id)}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:bg-muted"
                >
                  <Send className="h-4 w-4" /> Mark sent
                </button>
              )}
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:bg-muted"
            >
              <Printer className="h-4 w-4" /> Print
            </button>
            <button className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:bg-muted">
              <Download className="h-4 w-4" /> Download PDF
            </button>
            {inv.status !== "Cancelled" && (
              <button
                onClick={() => {
                  if (confirm("Cancel this invoice? Number stays reserved for audit."))
                    store.cancelInvoice(inv.id);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
              >
                <XCircle className="h-4 w-4" /> Cancel invoice
              </button>
            )}
            <button
              onClick={async () => {
                if (confirm("Delete this invoice permanently?")) {
                  await store.deleteInvoice(inv.id);
                  nav({ to: "/app/invoices" });
                }
              }}
              className="inline-flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>
      </div>

      {/* Printable invoice */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm print:mt-0 print:border-0 print:shadow-none">
        <div className="grid gap-8 border-b border-border bg-muted/30 p-8 md:grid-cols-2">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">From</div>
            <div className="mt-2 font-display text-xl font-semibold">{s.companyName}</div>
            <div className="mt-1 text-sm text-muted-foreground">{s.address}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              GSTIN: {s.gstin} · {s.email}
            </div>
          </div>
          <div className="md:text-right">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Tax Invoice
            </div>
            <div className="mt-2 font-mono text-xl font-semibold">{inv.number}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Place of supply: {stateName(inv.placeOfSupply)}
            </div>
            <div className="text-xs text-muted-foreground">
              Supply type:{" "}
              {inv.isExport ? "Export / Zero-rated" : t.intraState ? "Intra-state" : "Inter-state"}
            </div>
          </div>
        </div>

        <div className="grid gap-8 border-b border-border p-8 md:grid-cols-2">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Bill to</div>
            <div className="mt-2 font-semibold">{inv.buyerSnapshot.name}</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {inv.buyerSnapshot.billingAddress}
            </div>
            {inv.buyerSnapshot.gstin && (
              <div className="mt-1 text-xs text-muted-foreground">
                GSTIN: {inv.buyerSnapshot.gstin}
              </div>
            )}
            <div className="mt-1 text-xs text-muted-foreground">
              {inv.buyerSnapshot.email} · {inv.buyerSnapshot.phone}
            </div>
          </div>
          <div className="text-sm md:text-right">
            <Meta k="Invoice date" v={new Date(inv.invoiceDate).toLocaleDateString("en-IN")} />
            <Meta k="Due date" v={new Date(inv.dueDate).toLocaleDateString("en-IN")} />
            <Meta k="Status" v={inv.status} />
          </div>
        </div>

        <div className="p-8">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2">#</th>
                <th className="py-2">Description</th>
                <th className="py-2">HSN</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate</th>
                <th className="py-2 text-right">Taxable</th>
                <th className="py-2 text-right">GST</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it, i) => {
                const gross = it.qty * it.rate;
                const taxable = gross - (gross * it.discountPct) / 100;
                const gst = inv.isExport ? 0 : (taxable * it.gstRate) / 100;
                return (
                  <tr key={it.id} className="border-b border-border/70">
                    <td className="py-3 text-muted-foreground">{i + 1}</td>
                    <td className="py-3">
                      {it.description}
                      {it.discountPct ? (
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({it.discountPct}% disc)
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 text-xs">{it.hsn || "—"}</td>
                    <td className="py-3 text-right tabular-nums">
                      {it.qty} {it.unit}
                    </td>
                    <td className="py-3 text-right tabular-nums">{currency(it.rate)}</td>
                    <td className="py-3 text-right tabular-nums">{currency(taxable)}</td>
                    <td className="py-3 text-right tabular-nums text-xs">
                      {inv.isExport ? "—" : `${it.gstRate}% · ${currency(gst)}`}
                    </td>
                    <td className="py-3 text-right tabular-nums font-medium">
                      {currency(taxable + gst)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                HSN-wise GST summary
              </h4>
              <table className="mt-2 w-full text-xs">
                <thead className="text-left text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-1">HSN</th>
                    <th className="py-1 text-right">Taxable</th>
                    {t.intraState ? (
                      <>
                        <th className="py-1 text-right">CGST</th>
                        <th className="py-1 text-right">SGST</th>
                      </>
                    ) : (
                      <th className="py-1 text-right">IGST</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {hsnSummary.map((r) => (
                    <tr key={r.hsn} className="border-t border-border">
                      <td className="py-1">{r.hsn}</td>
                      <td className="py-1 text-right tabular-nums">{currency(r.taxable)}</td>
                      {t.intraState ? (
                        <>
                          <td className="py-1 text-right tabular-nums">{currency(r.cgst)}</td>
                          <td className="py-1 text-right tabular-nums">{currency(r.sgst)}</td>
                        </>
                      ) : (
                        <td className="py-1 text-right tabular-nums">{currency(r.igst)}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:ml-auto md:w-72 space-y-2 text-sm">
              <Row k="Subtotal" v={currency(t.subTotal)} />
              <Row k="Discount" v={"− " + currency(t.discountTotal)} />
              <Row k="Taxable value" v={currency(t.taxableTotal)} />
              {inv.isExport ? (
                <Row k="GST" v="0.00 (Export)" />
              ) : t.intraState ? (
                <>
                  <Row k="CGST" v={currency(t.cgst)} />
                  <Row k="SGST" v={currency(t.sgst)} />
                </>
              ) : (
                <Row k="IGST" v={currency(t.igst)} />
              )}
              <Row k="Round off" v={t.roundOff.toFixed(2)} />
              <div className="border-t border-border pt-2">
                <Row k="Grand total" v={currency(t.grandTotal)} big />
              </div>
              <div className="border-t border-border pt-2">
                <Row k="Amount paid" v={currency(inv.paidAmount)} />
              </div>
              <Row k="Balance due" v={currency(balance)} highlight={balance > 0} />
            </div>
          </div>

          {inv.notes && (
            <div className="mt-8 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
              <strong className="text-foreground">Notes:</strong> {inv.notes}
            </div>
          )}
          <div className="mt-8 text-center text-[11px] text-muted-foreground">
            This is a computer-generated invoice and does not require a signature.
          </div>
        </div>
      </div>

      {editingInvoice && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 print:hidden">
          <div className="w-full max-w-xl rounded-2xl bg-card p-6 shadow-xl">
            <h3 className="font-display text-xl font-semibold">Edit invoice</h3>
            <form onSubmit={onSaveInvoice} className="mt-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Status</span>
                  <select
                    value={invoiceForm.status}
                    onChange={(e) => setInvoiceForm((s) => ({ ...s, status: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  >
                    {[
                      "Draft",
                      "Generated",
                      "Sent",
                      "Pending",
                      "Overdue",
                      "Partially Paid",
                      "Paid",
                      "Cancelled",
                    ].map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Due date</span>
                  <input
                    type="date"
                    value={invoiceForm.dueDate}
                    onChange={(e) => setInvoiceForm((s) => ({ ...s, dueDate: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  />
                </label>
                <label className="text-sm md:col-span-2">
                  <span className="mb-1 block text-muted-foreground">Place of supply</span>
                  <select
                    value={invoiceForm.placeOfSupply}
                    onChange={(e) => setInvoiceForm((s) => ({ ...s, placeOfSupply: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  >
                    {STATES.map((state) => (
                      <option key={state.code} value={state.code}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-sm">
                <span className="mb-1 block text-muted-foreground">Notes</span>
                <textarea
                  rows={3}
                  value={invoiceForm.notes}
                  onChange={(e) => setInvoiceForm((s) => ({ ...s, notes: e.target.value }))}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingInvoice(false)}
                  className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 print:hidden"
          onClick={() => setPayOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-semibold">Record payment</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Outstanding balance: {currency(balance)}
            </p>
            <input
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(+e.target.value || 0)}
              className="mt-4 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setPayOpen(false)}
                className="rounded-full border border-border px-4 py-2 text-xs font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  store.recordPayment(inv.id, payAmount, t.grandTotal);
                  setPayOpen(false);
                }}
                className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Save payment
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="mt-1 text-xs">
      <span className="text-muted-foreground">{k}: </span>
      <span className="font-medium">{v}</span>
    </div>
  );
}
function Row({
  k,
  v,
  big,
  highlight,
}: {
  k: string;
  v: string;
  big?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className={`flex justify-between ${highlight ? "text-destructive" : ""}`}>
      <span className="text-muted-foreground">{k}</span>
      <span
        className={`tabular-nums ${big ? "font-display text-lg font-semibold text-foreground" : "font-medium"}`}
      >
        {v}
      </span>
    </div>
  );
}
