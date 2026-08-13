import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";
import {
  FileCheck,
  Zap,
  Send,
  TrendingUp,
  Shield,
  Users,
  Calculator,
  Database,
  Bell,
  FileSpreadsheet,
  Lock,
  Globe,
} from "lucide-react";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Features — Bahikhata GST Invoicing" },
      {
        name: "description",
        content:
          "GST logic, PDF automation, payment tracking, role-based access and audit trails — every feature Indian businesses need.",
      },
      { property: "og:title", content: "Features — Bahikhata GST Invoicing" },
      {
        property: "og:description",
        content: "Explore GST logic, automation, payments, and audit-ready records.",
      },
    ],
  }),
  component: FeaturesPage,
});

const groups = [
  {
    label: "Compliance",
    items: [
      {
        icon: FileCheck,
        title: "Place-of-supply engine",
        desc: "One reusable function decides CGST+SGST vs IGST — client-side preview and server-side validation stay in sync.",
      },
      {
        icon: Calculator,
        title: "HSN-wise GST summary",
        desc: "Every invoice ships with the aggregated HSN table your GSTR-1 filing needs.",
      },
      {
        icon: Globe,
        title: "Export & SEZ invoices",
        desc: "Zero-rated supply, LUT reference, and Export/SEZ labeling handled per the rulebook.",
      },
    ],
  },
  {
    label: "Automation",
    items: [
      {
        icon: Zap,
        title: "n8n PDF pipeline",
        desc: "Templated HTML-to-PDF with your branding, delivered to Supabase Storage in seconds.",
      },
      {
        icon: Send,
        title: "Multi-channel delivery",
        desc: "Email and WhatsApp channels driven by webhooks; retry logic built in.",
      },
      {
        icon: Bell,
        title: "Overdue nudges",
        desc: "Nightly cron flips Pending → Overdue and can trigger polite reminders.",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        icon: TrendingUp,
        title: "Real-time dashboard",
        desc: "Revenue, pending payments, top debtors, and a rolling 12-month trend chart.",
      },
      {
        icon: FileSpreadsheet,
        title: "Reports & exports",
        desc: "Monthly sales, GSTR-ready summaries, customer statements — Excel and PDF.",
      },
      {
        icon: Database,
        title: "Supabase source of truth",
        desc: "Every invoice, payment, and audit event lives in one Postgres you own.",
      },
    ],
  },
  {
    label: "Trust",
    items: [
      {
        icon: Users,
        title: "Role-based access",
        desc: "Admin, Billing Executive, and Viewer — scoped by RLS at the database layer.",
      },
      {
        icon: Shield,
        title: "Audit trail",
        desc: "Who changed what, when — down to the field level, on every customer and invoice.",
      },
      {
        icon: Lock,
        title: "Frozen buyer snapshot",
        desc: "Historical invoices never mutate — a customer edit today can't touch last year's filing.",
      },
    ],
  },
];

function FeaturesPage() {
  return (
    <SiteLayout>
      <section className="border-b border-border bg-[radial-gradient(ellipse_at_top,_var(--cream),_var(--background))] py-20">
        <div className="container-x max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Features</p>
          <h1 className="mt-3 text-5xl font-semibold text-foreground md:text-6xl">
            Every detail the GST rulebook demands.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            A tour of what's inside Bahikhata — grouped by what your team actually does with it.
          </p>
        </div>
      </section>
      <section className="py-20">
        <div className="container-x space-y-20">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="flex items-baseline justify-between border-b border-border pb-4">
                <h2 className="font-display text-3xl font-semibold text-foreground">{g.label}</h2>
                <span className="text-xs uppercase tracking-widest text-muted-foreground">
                  {g.items.length} capabilities
                </span>
              </div>
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {g.items.map((i) => (
                  <div
                    key={i.title}
                    className="rounded-2xl border border-border bg-card p-8 transition hover:border-accent"
                  >
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                      <i.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-lg font-semibold text-foreground">{i.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{i.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="pb-24">
        <div className="container-x">
          <div className="rounded-3xl bg-primary p-12 text-center text-primary-foreground md:p-16">
            <h2 className="font-display text-4xl">See it in your own workflow.</h2>
            <p className="mx-auto mt-4 max-w-xl text-primary-foreground/70">
              Book a 20-minute walkthrough with our team — bring one of your existing invoices.
            </p>
            <Link
              to="/contact"
              className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90"
            >
              Request a demo
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
