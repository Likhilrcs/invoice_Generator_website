import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { store } from "@/lib/store";
import { STATES, GSTIN_REGEX, CUSTOMER_TYPES } from "@/lib/gst";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/app/customers/new")({
  component: NewCustomer,
});

function NewCustomer() {
  const nav = useNavigate();
  const [f, setF] = useState({
    name: "",
    gstin: "",
    stateCode: "",
    billingAddress: "",
    shippingAddress: "",
    sameShipping: true,
    contact: "",
    email: "",
    phone: "",
    type: "B2B" as "B2B" | "B2C" | "Export",
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  function onGstin(v: string) {
    const up = v.toUpperCase();
    set("gstin", up);
    if (up.length >= 2) set("stateCode", up.slice(0, 2));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!f.name.trim()) return setError("Customer name is required");
    if (!f.email.trim()) return setError("Email is required");
    if (!f.phone.trim()) return setError("Phone is required");
    if (!f.stateCode) return setError("State is required");
    if (!f.billingAddress.trim()) return setError("Billing address is required");
    if (f.gstin && !GSTIN_REGEX.test(f.gstin)) return setError("Invalid GSTIN format");

    try {
      await store.addCustomer({
        name: f.name.trim(),
        gstin: f.gstin.trim() || undefined,
        stateCode: f.stateCode,
        billingAddress: f.billingAddress.trim(),
        shippingAddress: f.sameShipping ? undefined : f.shippingAddress.trim(),
        contact: f.contact.trim() || undefined,
        email: f.email.trim(),
        phone: f.phone.trim(),
        type: f.type,
        notes: f.notes.trim() || undefined,
      });
      nav({ to: "/app/customers" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create customer");
    }
  }

  return (
    <AppShell>
      <Link
        to="/app/customers"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to customers
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold">Add customer</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Reused across all future invoices. State drives CGST/SGST vs IGST.
      </p>

      <form
        onSubmit={onSubmit}
        className="mt-8 max-w-3xl space-y-6 rounded-2xl border border-border bg-card p-8"
      >
        {error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Customer name *" value={f.name} onChange={(v) => set("name", v)} />
          <Field
            label="Customer type"
            as="select"
            value={f.type}
            onChange={(v) => set("type", v as "B2B" | "B2C" | "Export")}
          >
            {CUSTOMER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Field>
          <Field
            label="GSTIN (optional)"
            value={f.gstin}
            onChange={onGstin}
            placeholder="29ABCDE1234F1Z5"
          />
          <Field
            label="State *"
            as="select"
            value={f.stateCode}
            onChange={(v) => set("stateCode", v)}
          >
            <option value="">Select state</option>
            {STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </Field>
          <Field label="Email *" type="email" value={f.email} onChange={(v) => set("email", v)} />
          <Field label="Phone *" value={f.phone} onChange={(v) => set("phone", v)} />
          <Field label="Contact person" value={f.contact} onChange={(v) => set("contact", v)} />
        </div>

        <Field
          label="Billing address *"
          as="textarea"
          value={f.billingAddress}
          onChange={(v) => set("billingAddress", v)}
        />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.sameShipping}
            onChange={(e) => set("sameShipping", e.target.checked)}
          />
          Shipping address is same as billing
        </label>
        {!f.sameShipping && (
          <Field
            label="Shipping address"
            as="textarea"
            value={f.shippingAddress}
            onChange={(v) => set("shippingAddress", v)}
          />
        )}
        <Field
          label="Internal notes"
          as="textarea"
          value={f.notes}
          onChange={(v) => set("notes", v)}
        />

        <div className="flex justify-end gap-3 border-t border-border pt-6">
          <Link
            to="/app/customers"
            className="rounded-full border border-border px-5 py-2 text-sm font-medium hover:bg-muted"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Save customer
          </button>
        </div>
      </form>
    </AppShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  as = "input",
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  as?: "input" | "textarea" | "select";
  children?: React.ReactNode;
}) {
  const cls =
    "mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2";
  return (
    <div className={as === "textarea" ? "md:col-span-2" : ""}>
      <label className="text-sm font-medium text-foreground">{label}</label>
      {as === "input" && (
        <input
          type={type}
          className={cls}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {as === "textarea" && (
        <textarea
          rows={3}
          className={cls}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {as === "select" && (
        <select className={cls} value={value} onChange={(e) => onChange(e.target.value)}>
          {children}
        </select>
      )}
    </div>
  );
}
