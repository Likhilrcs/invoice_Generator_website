import { createFileRoute, Link } from "@tanstack/react-router";
import { FileCheck, Eye, EyeOff, ArrowRight, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api, setAuthSession } from "@/lib/api";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account — Bahikhata" },
      {
        name: "description",
        content:
          "Start your 14-day free trial. No credit card required. Setup your GST invoicing in under 5 minutes.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignupPage,
});

const perks = [
  "14-day free trial, no card required",
  "GST-compliant invoices from day one",
  "Setup in under 5 minutes",
  "Cancel anytime",
];

function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);
    try {
      const auth = await api.signup({
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        business: String(form.get("business") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });
      setAuthSession(auth);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--cream),_var(--background))] flex flex-col">
      {/* Top bar */}
      <header className="flex h-16 items-center px-6 md:px-10">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm transition group-hover:bg-primary/90">
            <FileCheck className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">Bahikhata</span>
        </Link>
        <div className="ml-auto text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl">
          <div className="grid gap-10 lg:grid-cols-5">
            {/* Left panel — value prop */}
            <div className="hidden lg:flex lg:col-span-2 flex-col justify-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-accent">
                14-day free trial
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] text-foreground">
                GST invoicing that just works.
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Join 1,200+ Indian businesses that raise compliant invoices, track payments, and
                keep their books audit-ready — all in one place.
              </p>
              <ul className="mt-8 space-y-3">
                {perks.map((p) => (
                  <li key={p} className="flex items-center gap-3 text-sm text-foreground">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                    {p}
                  </li>
                ))}
              </ul>

              {/* Testimonial */}
              <div className="mt-10 rounded-2xl border border-border bg-card p-5">
                <p className="text-sm italic leading-relaxed text-muted-foreground">
                  "We closed month-end billing in a single afternoon — down from three days."
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    PN
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Priya Nair</p>
                    <p className="text-[11px] text-muted-foreground">
                      Finance Lead, Anvaya Exports
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right panel — form */}
            <div className="lg:col-span-3">
              <div className="rounded-3xl border border-border bg-card shadow-xl shadow-foreground/5 px-8 py-10 md:px-10">
                {done ? (
                  /* Success state */
                  <div className="flex flex-col items-center text-center py-6">
                    <div className="grid h-16 w-16 place-items-center rounded-full bg-accent/20 text-accent">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h2 className="mt-6 font-display text-3xl font-semibold text-foreground">
                      You're in!
                    </h2>
                    <p className="mt-3 max-w-xs text-sm text-muted-foreground">
                      Check your inbox to verify your email, then jump straight into your dashboard.
                    </p>
                    <Link
                      to="/app"
                      id="go-to-dashboard"
                      className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90"
                    >
                      Go to dashboard <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="mb-8">
                      <h2 className="font-display text-3xl font-semibold text-foreground">
                        Create your account
                      </h2>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Free for 14 days. No credit card needed.
                      </p>
                    </div>

                    {error && (
                      <div className="mb-5 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />
                        {error}
                      </div>
                    )}

                    <form id="signup-form" onSubmit={onSubmit} className="space-y-4">
                      {/* Name row */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="signup-first-name"
                            className="block text-sm font-medium text-foreground mb-1.5"
                          >
                            First name
                          </label>
                          <input
                            id="signup-first-name"
                            name="firstName"
                            type="text"
                            autoComplete="given-name"
                            required
                            placeholder="Priya"
                            className="block w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none ring-ring transition focus:ring-2 focus:border-ring"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="signup-last-name"
                            className="block text-sm font-medium text-foreground mb-1.5"
                          >
                            Last name
                          </label>
                          <input
                            id="signup-last-name"
                            name="lastName"
                            type="text"
                            autoComplete="family-name"
                            required
                            placeholder="Nair"
                            className="block w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none ring-ring transition focus:ring-2 focus:border-ring"
                          />
                        </div>
                      </div>

                      {/* Business name */}
                      <div>
                        <label
                          htmlFor="signup-business"
                          className="block text-sm font-medium text-foreground mb-1.5"
                        >
                          Business name
                        </label>
                        <input
                          id="signup-business"
                          name="business"
                          type="text"
                          autoComplete="organization"
                          required
                          placeholder="Anvaya Exports Pvt. Ltd."
                          className="block w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none ring-ring transition focus:ring-2 focus:border-ring"
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <label
                          htmlFor="signup-email"
                          className="block text-sm font-medium text-foreground mb-1.5"
                        >
                          Work email
                        </label>
                        <input
                          id="signup-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          required
                          placeholder="priya@company.in"
                          className="block w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none ring-ring transition focus:ring-2 focus:border-ring"
                        />
                      </div>

                      {/* Password */}
                      <div>
                        <label
                          htmlFor="signup-password"
                          className="block text-sm font-medium text-foreground mb-1.5"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="signup-password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            required
                            minLength={8}
                            placeholder="Min. 8 characters"
                            className="block w-full rounded-xl border border-input bg-background px-4 py-2.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground outline-none ring-ring transition focus:ring-2 focus:border-ring"
                          />
                          <button
                            type="button"
                            id="toggle-signup-password"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          Use at least 8 characters.
                        </p>
                      </div>

                      {/* Submit */}
                      <button
                        id="signup-submit"
                        type="submit"
                        disabled={loading}
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {loading ? (
                          <>
                            <span className="h-4 w-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                            Creating account…
                          </>
                        ) : (
                          <>
                            Start free trial <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </form>

                    {/* Divider */}
                    <div className="my-6 flex items-center gap-4">
                      <div className="flex-1 border-t border-border" />
                      <span className="text-xs text-muted-foreground">or</span>
                      <div className="flex-1 border-t border-border" />
                    </div>

                    {/* Google OAuth */}
                    <button
                      id="google-signup"
                      type="button"
                      className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          fill="#EA4335"
                        />
                      </svg>
                      Sign up with Google
                    </button>
                  </>
                )}
              </div>

              <p className="mt-6 text-center text-xs text-muted-foreground">
                By creating an account you agree to our{" "}
                <Link to="/" className="underline hover:text-foreground">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/" className="underline hover:text-foreground">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
