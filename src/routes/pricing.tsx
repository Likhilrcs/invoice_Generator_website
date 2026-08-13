import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";
import { Check } from "lucide-react";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Bahikhata GST Invoicing" },
      {
        name: "description",
        content: "Simple, transparent pricing. Start free, upgrade when your billing volume grows.",
      },
      { property: "og:title", content: "Pricing — Bahikhata" },
      {
        property: "og:description",
        content: "Plans for solo founders, growing teams, and established businesses.",
      },
    ],
  }),
  component: PricingPage,
});

const tiers = [
  {
    name: "Starter",
    price: "₹0",
    tag: "Forever",
    desc: "For solo founders raising a handful of invoices each month.",
    features: [
      "Up to 20 invoices / month",
      "1 user",
      "Email delivery",
      "GST + HSN summary",
      "Community support",
    ],
    cta: "Start free",
    highlight: false,
  },
  {
    name: "Growth",
    price: "₹999",
    tag: "per month",
    desc: "For small teams that live inside their billing.",
    features: [
      "Unlimited invoices",
      "Up to 5 users",
      "Email + WhatsApp delivery",
      "Razorpay & Stripe integration",
      "Advanced reports",
      "Priority support",
    ],
    cta: "Start 14-day trial",
    highlight: true,
  },
  {
    name: "Business",
    price: "₹2,499",
    tag: "per month",
    desc: "For established businesses with an accountant on the team.",
    features: [
      "Everything in Growth",
      "Unlimited users + Viewer role",
      "Custom invoice templates",
      "Audit log exports",
      "Dedicated account manager",
      "SLA-backed uptime",
    ],
    cta: "Talk to sales",
    highlight: false,
  },
];

function PricingPage() {
  return (
    <SiteLayout>
      <section className="border-b border-border bg-[radial-gradient(ellipse_at_top,_var(--cream),_var(--background))] py-20 text-center">
        <div className="container-x">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Pricing</p>
          <h1 className="mt-3 text-5xl font-semibold text-foreground md:text-6xl">
            Priced for Indian businesses.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            All plans include GST compliance, PDF automation, and payment tracking. Upgrade when
            your invoice volume actually grows.
          </p>
        </div>
      </section>
      <section className="py-20">
        <div className="container-x grid gap-6 lg:grid-cols-3">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative flex flex-col rounded-3xl border p-8 ${t.highlight ? "border-primary bg-primary text-primary-foreground shadow-2xl shadow-primary/20 lg:-translate-y-4" : "border-border bg-card"}`}
            >
              {t.highlight && (
                <span className="absolute -top-3 left-8 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-2xl font-semibold">{t.name}</h3>
              <p
                className={`mt-2 text-sm ${t.highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}
              >
                {t.desc}
              </p>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-display text-5xl font-semibold">{t.price}</span>
                <span
                  className={`text-sm ${t.highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                >
                  {t.tag}
                </span>
              </div>
              <ul className="mt-8 space-y-3 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${t.highlight ? "text-accent" : "text-primary"}`}
                    />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/contact"
                className={`mt-10 rounded-full py-3 text-center text-sm font-semibold transition ${t.highlight ? "bg-accent text-accent-foreground hover:opacity-90" : "bg-primary text-primary-foreground hover:bg-primary/90"}`}
              >
                {t.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>
      <section className="pb-24">
        <div className="container-x max-w-3xl">
          <h2 className="font-display text-3xl text-foreground">Frequently asked</h2>
          <div className="mt-8 divide-y divide-border rounded-2xl border border-border bg-card">
            {[
              {
                q: "Is there a setup fee?",
                a: "No. Start on any plan, import your customers, raise your first invoice — all included.",
              },
              {
                q: "Can I switch plans later?",
                a: "Yes. Upgrade or downgrade anytime; we prorate the difference to the next billing cycle.",
              },
              {
                q: "Do you support multiple GSTINs?",
                a: "v1 is single-GSTIN by design. Multi-tenant support is on our v2 roadmap.",
              },
              {
                q: "Where is my data hosted?",
                a: "In Supabase's Mumbai region on Postgres with row-level security. You can export it any time.",
              },
            ].map((f) => (
              <div key={f.q} className="p-6">
                <h3 className="font-semibold text-foreground">{f.q}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
