import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Bahikhata" },
      {
        name: "description",
        content:
          "We build accounting software for the Indian tax code — not adapted from a US template.",
      },
      { property: "og:title", content: "About Bahikhata" },
      { property: "og:description", content: "Built in India, for the GST rulebook." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteLayout>
      <section className="border-b border-border bg-[radial-gradient(ellipse_at_top,_var(--cream),_var(--background))] py-20">
        <div className="container-x max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">About us</p>
          <h1 className="mt-3 text-5xl font-semibold text-foreground md:text-6xl">
            Accounting software written in the same language as the GST Act.
          </h1>
        </div>
      </section>
      <section className="py-20">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6 text-lg leading-relaxed text-foreground">
            <p>
              Bahikhata started in a chartered accountant's office in Bengaluru in 2024. We watched
              brilliant finance teams lose entire days to spreadsheets — mis-applying CGST versus
              IGST, chasing missing HSN codes, and stitching together PDFs by hand.
            </p>
            <p>
              The tools they were using weren't broken — they were foreign. Built for US sales tax,
              adapted for India as an afterthought. We wanted the opposite: a platform where
              place-of-supply, HSN summaries, financial-year sequences, and export invoicing are
              first-class citizens.
            </p>
            <p>
              Today, more than 1,200 Indian businesses run their billing on Bahikhata, and their CAs
              finally get clean books at the end of every quarter.
            </p>
          </div>
          <aside className="space-y-6 rounded-2xl border border-border bg-card p-8">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-accent">
                Founded
              </div>
              <div className="mt-1 font-display text-2xl">2024, Bengaluru</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-accent">
                Team
              </div>
              <div className="mt-1 font-display text-2xl">18 people, remote-first</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-accent">
                Backed by
              </div>
              <div className="mt-1 font-display text-2xl">Founders + operator angels</div>
            </div>
          </aside>
        </div>
      </section>
      <section className="border-t border-border bg-card py-20">
        <div className="container-x max-w-4xl">
          <h2 className="font-display text-3xl text-foreground">Our principles</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                t: "One source of truth",
                d: "Tax logic lives in exactly one function — the client preview and the server validator call the same code.",
              },
              {
                t: "Freeze history",
                d: "An invoice raised today should look identical in a decade. Buyer details are snapshotted, not referenced.",
              },
              {
                t: "Automate the boring",
                d: "Humans enter data. Machines render PDFs, deliver them, and reconcile payments.",
              },
            ].map((p) => (
              <div key={p.t} className="rounded-2xl border border-border bg-background p-6">
                <h3 className="font-semibold text-foreground">{p.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
