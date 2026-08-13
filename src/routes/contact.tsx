import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Bahikhata" },
      {
        name: "description",
        content: "Get in touch — book a demo, talk to sales, or reach support.",
      },
      { property: "og:title", content: "Contact Bahikhata" },
      { property: "og:description", content: "Reach the Bahikhata team." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [sent, setSent] = useState(false);
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSent(true);
  }
  return (
    <SiteLayout>
      <section className="border-b border-border bg-[radial-gradient(ellipse_at_top,_var(--cream),_var(--background))] py-20">
        <div className="container-x max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Contact</p>
          <h1 className="mt-3 text-5xl font-semibold text-foreground md:text-6xl">
            Let's talk billing.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Whether you want a demo, help migrating from Tally, or just want to say hi — we usually
            reply within a working day.
          </p>
        </div>
      </section>
      <section className="py-20">
        <div className="container-x grid gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-6">
            {[
              { icon: Mail, label: "Email us", value: "hello@bahikhata.in" },
              { icon: Phone, label: "Call us", value: "+91 98765 43210" },
              {
                icon: MapPin,
                label: "Visit us",
                value: "3rd floor, Church Street, Bengaluru 560001",
              },
            ].map((c) => (
              <div
                key={c.label}
                className="flex items-start gap-4 rounded-2xl border border-border bg-card p-6"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <c.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {c.label}
                  </div>
                  <div className="mt-1 font-medium text-foreground">{c.value}</div>
                </div>
              </div>
            ))}
          </div>
          <form
            onSubmit={onSubmit}
            className="lg:col-span-3 rounded-3xl border border-border bg-card p-8"
          >
            {sent ? (
              <div className="grid h-full min-h-[300px] place-items-center text-center">
                <div>
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground">
                    <Send className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-foreground">Message received</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Our team will get back within one working day.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <h2 className="font-display text-2xl text-foreground">Send us a message</h2>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <Field label="Full name" name="name" placeholder="Priya Nair" />
                  <Field
                    label="Work email"
                    name="email"
                    type="email"
                    placeholder="priya@company.in"
                  />
                  <Field label="Company" name="company" placeholder="Anvaya Exports" />
                  <Field label="Monthly invoices" name="volume" placeholder="e.g. 250" />
                </div>
                <div className="mt-4">
                  <label className="text-sm font-medium text-foreground">How can we help?</label>
                  <textarea
                    rows={5}
                    className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2"
                    placeholder="Tell us about your billing workflow…"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Send message <Send className="h-4 w-4" />
                </button>
              </>
            )}
          </form>
        </div>
      </section>
    </SiteLayout>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2"
      />
    </div>
  );
}
