import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck,
  Zap,
  Shield,
  TrendingUp,
  Users,
  Receipt,
  Send,
} from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import heroImg from "@/assets/hero-dashboard.jpg";

export const Route = createFileRoute("/")({
  component: Home,
});

const stats = [
  { value: "< 2 min", label: "Per invoice" },
  { value: "100%", label: "GST compliant" },
  { value: "1,200+", label: "Businesses" },
  { value: "₹840Cr", label: "Invoiced" },
];

const features = [
  {
    icon: FileCheck,
    title: "Auto CGST / SGST / IGST",
    desc: "Place-of-supply logic runs on every line — never mis-tax an interstate invoice again.",
  },
  {
    icon: Zap,
    title: "PDF in seconds",
    desc: "n8n renders your branded invoice PDF and drops it into Supabase Storage automatically.",
  },
  {
    icon: Send,
    title: "Email & WhatsApp delivery",
    desc: "Send finalized invoices to your buyer over their preferred channel with one click.",
  },
  {
    icon: TrendingUp,
    title: "Live payments dashboard",
    desc: "Razorpay & Stripe webhooks mark invoices Paid the moment the buyer transfers.",
  },
  {
    icon: Shield,
    title: "Audit-ready records",
    desc: "Frozen buyer snapshots, sequential invoice numbers, and a full change log per invoice.",
  },
  {
    icon: Users,
    title: "Role-based access",
    desc: "Admin, Billing Executive and Viewer roles — give your CA read-only access safely.",
  },
];

function Home() {
  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--cream),_var(--background))]" />
        <div className="container-x grid gap-12 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> New: WhatsApp invoice delivery
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[1.05] text-foreground md:text-6xl lg:text-7xl">
              GST invoicing,
              <br />
              <span className="italic text-primary">done in a minute.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">
              Bahikhata is the invoicing platform Indian businesses use to raise GST-compliant
              invoices, track payments, and keep their books audit-ready — without spreadsheets.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90"
              >
                Start 14-day free trial <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 text-sm font-medium text-foreground hover:bg-muted"
              >
                See how it works
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-muted-foreground">
              {["No credit card required", "Setup in 5 minutes", "Cancel anytime"].map((t) => (
                <div key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> {t}
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-accent/30 to-primary/20 blur-2xl" />
            <img
              src={heroImg}
              width={1600}
              height={1200}
              alt="GST invoice dashboard preview"
              className="relative rounded-2xl border border-border shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-border bg-card">
        <div className="container-x grid grid-cols-2 gap-8 py-12 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-display text-4xl font-semibold text-primary">{s.value}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-24">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">
              Everything you need
            </p>
            <h2 className="mt-3 text-4xl font-semibold text-foreground md:text-5xl">
              Built for the GST rulebook, not against it.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Every feature is designed around real Indian tax law — HSN codes, place-of-supply,
              financial-year sequences, and export invoices are all first-class.
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-border bg-card p-8 transition hover:border-accent hover:shadow-lg"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-foreground">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="bg-primary py-24 text-primary-foreground">
        <div className="container-x grid gap-16 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">
              The workflow
            </p>
            <h2 className="mt-3 text-4xl font-semibold md:text-5xl">
              From new customer to paid invoice — one flow.
            </h2>
            <p className="mt-4 text-lg text-primary-foreground/70">
              Your billing team saves the invoice; automation handles the rest. PDF rendering,
              delivery, and status updates all happen in the background.
            </p>
            <Link
              to="/how-it-works"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90"
            >
              Explore the full flow <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-4">
            {[
              {
                step: "01",
                title: "Add the customer",
                desc: "GSTIN validated, state auto-derived.",
              },
              {
                step: "02",
                title: "Add line items",
                desc: "HSN, qty, rate — GST calculated live.",
              },
              {
                step: "03",
                title: "Generate invoice",
                desc: "Sequential number locked, PDF triggered.",
              },
              {
                step: "04",
                title: "Deliver & track",
                desc: "Sent over email/WhatsApp; paid via Razorpay.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="flex items-start gap-6 rounded-2xl border border-primary-foreground/10 bg-primary-foreground/5 p-6 backdrop-blur"
              >
                <div className="font-display text-3xl font-semibold text-accent">{s.step}</div>
                <div>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-primary-foreground/70">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIAL */}
      <section className="py-24">
        <div className="container-x">
          <div className="mx-auto max-w-3xl text-center">
            <Receipt className="mx-auto h-8 w-8 text-accent" />
            <blockquote className="mt-6 font-display text-3xl italic leading-tight text-foreground md:text-4xl">
              "We used to close month-end billing in 3 days. With Bahikhata, our team wraps up in a
              single afternoon — and our CA finally stopped asking for reconciliation sheets."
            </blockquote>
            <div className="mt-8">
              <div className="font-semibold text-foreground">Priya Nair</div>
              <div className="text-sm text-muted-foreground">
                Finance Lead, Anvaya Exports Pvt. Ltd.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="container-x">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-primary/80 px-8 py-16 text-center text-primary-foreground md:px-16 md:py-24">
            <h2 className="mx-auto max-w-2xl text-4xl font-semibold md:text-5xl">
              Ready to raise your first compliant invoice?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-primary-foreground/70">
              Fourteen days on the house. Full features. No card. Import your customer list in one
              click.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/contact"
                className="rounded-full bg-accent px-7 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90"
              >
                Start free trial
              </Link>
              <Link
                to="/pricing"
                className="rounded-full border border-primary-foreground/30 px-7 py-3 text-sm font-semibold hover:bg-primary-foreground/10"
              >
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
