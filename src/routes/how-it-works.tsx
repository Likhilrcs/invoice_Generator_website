import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — Bahikhata" },
      {
        name: "description",
        content:
          "From customer creation to paid invoice — see how Bahikhata automates the full GST billing workflow.",
      },
      { property: "og:title", content: "How Bahikhata Works" },
      { property: "og:description", content: "The end-to-end billing workflow, explained." },
    ],
  }),
  component: HowPage,
});

const steps = [
  {
    n: "01",
    t: "Add or pick your customer",
    d: "GSTIN is regex-validated and the state code is derived from the first two digits automatically. Billing address defaults to shipping unless you toggle it off.",
  },
  {
    n: "02",
    t: "Add invoice line items",
    d: "HSN/SAC, qty, rate, per-line discount, GST rate. Line totals and the running invoice total recalculate on every keystroke.",
  },
  {
    n: "03",
    t: "Place-of-supply resolves the tax",
    d: "Same state as your company? CGST + SGST at half each. Different state? IGST at full rate. Export / SEZ? Zero-rated with the right label.",
  },
  {
    n: "04",
    t: "Save → invoice number locks",
    d: "A Postgres sequence hands out a duplicate-proof INV/2026-27/0001 number. Admin can override with a mandatory reason for historical migrations.",
  },
  {
    n: "05",
    t: "n8n renders the PDF",
    d: "Your finalized payload webhooks into n8n, HTML renders to a branded A4 PDF, and the file is written to Supabase Storage. The UI unlocks once pdf_url appears.",
  },
  {
    n: "06",
    t: "Deliver & get paid",
    d: "Send via email or WhatsApp. Razorpay/Stripe webhooks capture payment events and flip the invoice status to Partially Paid or Paid in real time.",
  },
];

function HowPage() {
  return (
    <SiteLayout>
      <section className="border-b border-border bg-[radial-gradient(ellipse_at_top,_var(--cream),_var(--background))] py-20">
        <div className="container-x max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">
            How it works
          </p>
          <h1 className="mt-3 text-5xl font-semibold text-foreground md:text-6xl">
            Six steps. Zero spreadsheets.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Your team enters the data. Automation handles the rest — PDF rendering, delivery, and
            payment reconciliation.
          </p>
        </div>
      </section>
      <section className="py-20">
        <div className="container-x">
          <ol className="mx-auto max-w-3xl space-y-6">
            {steps.map((s, i) => (
              <li
                key={s.n}
                className="relative flex gap-6 rounded-2xl border border-border bg-card p-8"
              >
                <div className="shrink-0">
                  <div className="font-display text-4xl font-semibold text-accent">{s.n}</div>
                  {i < steps.length - 1 && <div className="mx-auto mt-3 h-full w-px bg-border" />}
                </div>
                <div className="pt-1">
                  <h2 className="text-2xl font-semibold text-foreground">{s.t}</h2>
                  <p className="mt-2 text-muted-foreground">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="pb-24">
        <div className="container-x max-w-3xl text-center">
          <h2 className="font-display text-3xl text-foreground">That's the whole loop.</h2>
          <p className="mt-3 text-muted-foreground">
            Onboard in an afternoon and raise your first compliant invoice before the tea gets cold.
          </p>
          <Link
            to="/contact"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Try Bahikhata free <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
