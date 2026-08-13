import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell, StatusBadge } from "@/components/app-shell";
import { CustomerInvoicesSendDialog } from "@/components/customer-invoices-send-dialog";
import { useDB, store } from "@/lib/store";
import { computeTotals, currency, stateName, STATES, CUSTOMER_TYPES } from "@/lib/gst";
import { ArrowLeft, FileText, Mail, Phone, MapPin, Building2, Plus, Pencil } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/app/customers/$id")({
  component: CustomerDetail,
});

function CustomerDetail() {
  const { id } = Route.useParams();
  const db = useDB();
  const nav = useNavigate();
  const c = db.customers.find((x) => x.id === id);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customerForm, setCustomerForm] = useState({
    name: "",
    gstin: "",
    stateCode: "",
    billingAddress: "",
    email: "",
    phone: "",
    type: "B2B" as "B2B" | "B2C" | "Export",
    notes: "",
  });
  if (!c)
    return (
      <AppShell>
        <p>Customer not found.</p>
      </AppShell>
    );

  const invs = db.invoices.filter((i) => i.customerId === id);
  const withTotals = invs.map((i) => ({
    inv: i,
    t: computeTotals(i.items, db.settings.stateCode, i.buyerSnapshot.stateCode, i.isExport),
  }));
  const billed = withTotals.reduce((s, { t }) => s + t.grandTotal, 0);
  const outstanding = withTotals
    .filter(({ inv }) => inv.status !== "Paid" && inv.status !== "Cancelled")
    .reduce((s, { inv, t }) => s + (t.grandTotal - inv.paidAmount), 0);
  const lastInvoice = invs[0]?.invoiceDate;

  async function onSaveCustomer(e: React.FormEvent) {
    e.preventDefault();
    await store.updateCustomer(id, {
      name: customerForm.name.trim(),
      gstin: customerForm.gstin.trim() || undefined,
      stateCode: customerForm.stateCode,
      billingAddress: customerForm.billingAddress.trim(),
      email: customerForm.email.trim(),
      phone: customerForm.phone.trim(),
      type: customerForm.type,
      notes: customerForm.notes.trim() || undefined,
    });
    setEditingCustomer(false);
  }

  return (
    <AppShell>
      <Link
        to="/app/customers"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to customers
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">{c.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {c.type} · {stateName(c.stateCode)}
            {c.gstin ? ` · GSTIN ${c.gstin}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <CustomerInvoicesSendDialog
            customer={c}
            invoices={invs}
            settings={db.settings}
            triggerClassName="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            triggerLabel="Send invoices"
          />
          <button
            onClick={() => {
              setCustomerForm({
                name: c.name,
                gstin: c.gstin ?? "",
                stateCode: c.stateCode,
                billingAddress: c.billingAddress,
                email: c.email,
                phone: c.phone,
                type: c.type,
                notes: c.notes ?? "",
              });
              setEditingCustomer(true);
            }}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            <span className="inline-flex items-center gap-2">
              <Pencil className="h-4 w-4" /> Edit
            </span>
          </button>
          <button
            onClick={() => {
              void store.softDeleteCustomer(c.id);
              nav({ to: "/app/customers" });
            }}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            Delete
          </button>
          <Link
            to="/app/invoices/new"
            search={{ customerId: c.id } as never}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> New invoice
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <MetricCard label="Lifetime billed" value={currency(billed)} />
        <MetricCard
          label="Outstanding"
          value={currency(outstanding)}
          tone={outstanding > 0 ? "bad" : "muted"}
        />
        <MetricCard label="Total invoices" value={invs.length.toString()} />
        <MetricCard
          label="Last invoice"
          value={lastInvoice ? new Date(lastInvoice).toLocaleDateString("en-IN") : "—"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-6 text-sm">
          <h3 className="font-semibold text-foreground">Contact</h3>
          <ul className="mt-4 space-y-2 text-muted-foreground">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> {c.email}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4" /> {c.phone}
            </li>
            {c.contact && (
              <li className="flex items-center gap-2">
                <Building2 className="h-4 w-4" /> {c.contact}
              </li>
            )}
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4" /> <span>{c.billingAddress}</span>
            </li>
          </ul>
        </div>
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h3 className="font-semibold text-foreground">Invoice history</h3>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="divide-y divide-border">
            {withTotals.length === 0 && (
              <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                No invoices yet.
              </div>
            )}
            {withTotals.map(({ inv, t }) => (
              <Link
                key={inv.id}
                to="/app/invoices/$id"
                params={{ id: inv.id }}
                className="flex items-center justify-between gap-4 px-6 py-3 hover:bg-muted/50"
              >
                <div>
                  <div className="font-medium">{inv.number}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(inv.invoiceDate).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{currency(t.grandTotal)}</div>
                  <StatusBadge status={inv.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {editingCustomer && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="font-display text-xl font-semibold">Edit customer</h3>
            <form onSubmit={onSaveCustomer} className="mt-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Name</span>
                  <input
                    value={customerForm.name}
                    onChange={(e) => setCustomerForm((s) => ({ ...s, name: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Type</span>
                  <select
                    value={customerForm.type}
                    onChange={(e) => setCustomerForm((s) => ({ ...s, type: e.target.value as "B2B" | "B2C" | "Export" }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  >
                    {CUSTOMER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">GSTIN</span>
                  <input
                    value={customerForm.gstin}
                    onChange={(e) => setCustomerForm((s) => ({ ...s, gstin: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">State</span>
                  <select
                    value={customerForm.stateCode}
                    onChange={(e) => setCustomerForm((s) => ({ ...s, stateCode: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  >
                    {STATES.map((state) => (
                      <option key={state.code} value={state.code}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Email</span>
                  <input
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm((s) => ({ ...s, email: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Phone</span>
                  <input
                    value={customerForm.phone}
                    onChange={(e) => setCustomerForm((s) => ({ ...s, phone: e.target.value }))}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2"
                  />
                </label>
              </div>
              <label className="block text-sm">
                <span className="mb-1 block text-muted-foreground">Billing address</span>
                <textarea
                  rows={3}
                  value={customerForm.billingAddress}
                  onChange={(e) => setCustomerForm((s) => ({ ...s, billingAddress: e.target.value }))}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-muted-foreground">Notes</span>
                <textarea
                  rows={2}
                  value={customerForm.notes}
                  onChange={(e) => setCustomerForm((s) => ({ ...s, notes: e.target.value }))}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(false)}
                  className="rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function MetricCard({
  label,
  value,
  tone = "muted",
}: {
  label: string;
  value: string;
  tone?: "bad" | "muted";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div
        className={`mt-2 font-display text-2xl font-semibold ${tone === "bad" ? "text-destructive" : "text-foreground"}`}
      >
        {value}
      </div>
    </div>
  );
}
