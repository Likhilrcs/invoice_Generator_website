import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useDB, store } from "@/lib/store";
import { STATES } from "@/lib/gst";
import { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";

export const Route = createFileRoute("/app/settings/")({
  component: SettingsPage,
});

function SettingsPage() {
  const db = useDB();
  const [f, setF] = useState(db.settings);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setF(db.settings), [db.settings]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await store.updateSettings(f);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save settings");
    }
  }

  return (
    <AppShell>
      <h1 className="font-display text-3xl font-semibold">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Company profile and invoice sequence configuration.
      </p>

      <form
        onSubmit={save}
        className="mt-8 max-w-3xl space-y-6 rounded-2xl border border-border bg-card p-8"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Company profile
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Company name"
            value={f.companyName}
            onChange={(v) => set("companyName", v)}
          />
          <Field label="GSTIN" value={f.gstin} onChange={(v) => set("gstin", v.toUpperCase())} />
          <div>
            <label className="text-sm font-medium">Home state</label>
            <select
              value={f.stateCode}
              onChange={(e) => set("stateCode", e.target.value)}
              className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              {STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <Field label="Email" value={f.email} onChange={(v) => set("email", v)} />
          <Field label="Phone" value={f.phone} onChange={(v) => set("phone", v)} />
        </div>
        <Field
          label="Registered address"
          as="textarea"
          value={f.address}
          onChange={(v) => set("address", v)}
        />

        <h2 className="border-t border-border pt-6 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Invoice numbering
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Invoice prefix"
            value={f.invoicePrefix}
            onChange={(v) => set("invoicePrefix", v)}
          />
          <label className="flex items-end gap-2 text-sm">
            <input
              type="checkbox"
              checked={f.resetSequenceYearly}
              onChange={(e) => set("resetSequenceYearly", e.target.checked)}
            />
            Reset sequence every financial year (April 1)
          </label>
        </div>
        <div className="rounded-lg bg-muted/50 p-4 text-xs text-muted-foreground">
          Current sequence for this FY:{" "}
          <span className="font-semibold text-foreground">
            {Object.values(db.sequences).reduce((a, b) => Math.max(a, b), 0)}
          </span>
          . Next invoice:{" "}
          <span className="font-mono font-semibold text-foreground">
            {f.invoicePrefix}/{new Date().getFullYear() >= new Date().getFullYear() ? "" : ""}…
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-6">
          <button
            type="button"
            onClick={() => {
              void store.refresh();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh from MongoDB
          </button>
          <div className="flex items-center gap-3">
            {error ? <span className="text-xs text-destructive">{error}</span> : null}
            {saved && <span className="text-xs text-emerald-600">Saved ✓</span>}
            <button
              type="submit"
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Save settings
            </button>
          </div>
        </div>
      </form>
    </AppShell>
  );
}

function Field({
  label,
  value,
  onChange,
  as = "input",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  as?: "input" | "textarea";
}) {
  const cls =
    "mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2";
  return (
    <div className={as === "textarea" ? "md:col-span-2" : ""}>
      <label className="text-sm font-medium">{label}</label>
      {as === "input" ? (
        <input value={value} onChange={(e) => onChange(e.target.value)} className={cls} />
      ) : (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cls}
        />
      )}
    </div>
  );
}
