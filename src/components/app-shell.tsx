import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  FileText,
  BarChart3,
  Settings,
  Plus,
  FileCheck,
  LogOut,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { clearAuthSession, getAuthToken, type ApiUser } from "@/lib/api";
import { useDB } from "@/lib/store";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/app/customers", label: "Customers", icon: Users },
  { to: "/app/invoices", label: "Invoices", icon: FileText },
  { to: "/app/reports", label: "Reports", icon: BarChart3 },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children?: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const db = useDB();
  const user = getStoredUser();
  const token = getAuthToken();
  const displayName = user ? [user.firstName, user.lastName].filter(Boolean).join(" ") : "there";
  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email[0].toUpperCase()
    : "U";
  const companyName = db.settings.companyName || "Bahikhata";

  function logout() {
    clearAuthSession();
    window.location.href = "/login";
  }

  useEffect(() => {
    if (!token) {
      window.location.href = "/login";
    }
  }, [token]);

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
          <Link to="/" className="flex items-center gap-2 border-b border-border px-6 py-5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <FileCheck className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-semibold">{companyName}</span>
          </Link>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {nav.map((n) => {
              const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  <n.icon className="h-4 w-4" /> {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-3">
            <Link
              to="/app/invoices/new"
              className="flex items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> New Invoice
            </Link>
            <button
              type="button"
              onClick={logout}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur">
            <div className="md:hidden">
              <Link to="/" className="font-display text-lg font-semibold">
                {companyName}
              </Link>
            </div>
            <div className="hidden md:block">
              <h1 className="text-sm text-muted-foreground">
                Welcome back, <span className="font-medium text-foreground">{displayName}</span>
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/app/invoices/new"
                className="hidden md:inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-3.5 w-3.5" /> Invoice
              </Link>
              <div className="grid h-9 w-9 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                {initials}
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>
          </header>
          <div className="p-6 md:p-8">{children ?? <Outlet />}</div>
        </div>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card md:hidden">
        {nav.map((n) => {
          const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
          return (
            <Link
              key={n.to}
              to={n.to}
              className={`flex flex-col items-center gap-1 py-2 text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function getStoredUser(): ApiUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("bahikhata_user");
    return raw ? (JSON.parse(raw) as ApiUser) : null;
  } catch {
    return null;
  }
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Draft: "bg-muted text-muted-foreground",
    Generated: "bg-blue-100 text-blue-700",
    Sent: "bg-indigo-100 text-indigo-700",
    Pending: "bg-amber-100 text-amber-800",
    Overdue: "bg-red-100 text-red-700",
    "Partially Paid": "bg-orange-100 text-orange-800",
    Paid: "bg-emerald-100 text-emerald-800",
    Cancelled: "bg-gray-200 text-gray-600 line-through",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${map[status] ?? "bg-muted"}`}
    >
      {status}
    </span>
  );
}
