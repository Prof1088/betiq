"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, CalendarDays, BrainCircuit, BarChart3, User,
  Bell, LogOut, Gem, Radar,
} from "lucide-react";
import { LogoLink } from "./logo";
import { cn } from "@/lib/utils";

const DESKTOP_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/fixtures", label: "Fixtures" },
  { href: "/picks", label: "AI Picks" },
  { href: "/live", label: "Live" },
  { href: "/results", label: "Results" },
  { href: "/slip-analyzer", label: "Slip Analyzer" },
  { href: "/assistant", label: "AI Assistant" },
  { href: "/watchlist", label: "Watchlist" },
];

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/fixtures", label: "Fixtures", icon: CalendarDays },
  { href: "/picks", label: "AI Picks", icon: BrainCircuit },
  { href: "/results", label: "Results", icon: BarChart3 },
  { href: "/profile", label: "Profile", icon: User },
];

export function ShellClient({
  children,
  email,
  role,
  premium,
  unread,
}: {
  children: React.ReactNode;
  email: string | null;
  role: string;
  premium: boolean;
  unread: number;
}) {
  const pathname = usePathname();
  const active = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="min-h-dvh bg-ink-850">
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-40 border-b border-line bg-ink-900/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
          <LogoLink />
          {premium && (
            <span className="chip hidden bg-gold/15 text-gold sm:inline-flex">
              <Gem size={11} /> PREMIUM
            </span>
          )}
          <nav className="ml-2 hidden flex-1 items-center gap-1 lg:flex xl:flex">
            {DESKTOP_NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted transition hover:text-white",
                  active(n.href) && "bg-white/5 text-accent"
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/notifications"
              className="relative rounded-lg p-2 text-muted transition hover:text-white"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-ink-900">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            {!premium && (
              <Link
                href="/premium"
                className="hidden rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-accent-bright sm:block"
              >
                GET PREMIUM
              </Link>
            )}
            {email ? (
              <form action="/api/auth/logout" method="post" className="hidden sm:block">
                <button
                  type="button"
                  onClick={() => void fetch("/api/auth/logout", { method: "POST" }).then(() => location.assign("/"))}
                  className="rounded-lg p-2 text-muted transition hover:text-rose-400"
                  aria-label="Log out"
                >
                  <LogOut size={17} />
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-slate-200"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      <main className="mx-auto w-full max-w-7xl px-3 pb-24 pt-4 sm:px-6 lg:pb-10">
        {children}
      </main>

      {/* ── Mobile bottom nav (§13) ── */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((n) => {
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-muted transition",
                  active(n.href) && "text-accent"
                )}
              >
                <Icon size={20} strokeWidth={active(n.href) ? 2.4 : 2} />
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* live quick-link on mobile above bottom bar */}
      <Link
        href="/live"
        className="fixed bottom-20 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-ink-900 shadow-glow transition hover:bg-accent-bright lg:hidden"
        aria-label="Live matches"
      >
        <Radar size={20} />
      </Link>
    </div>
  );
}

export function roleLabel(role: string): string {
  return role === "ADMIN" ? "Admin" : "Member";
}
