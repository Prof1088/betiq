import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/users", label: "Users" },
  { href: "/performance", label: "AI Performance ↗" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") redirect("/login");

  return (
    <div className="min-h-dvh bg-ink-850">
      <div className="border-b border-line bg-ink-900/80">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="chip bg-gold/15 text-gold">ADMIN</span>
            <span className="text-xs text-muted">{user.email}</span>
          </div>
          <nav className="mt-2 flex gap-1 overflow-x-auto">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-white/5 hover:text-white"
              >
                {n.label}
              </Link>
            ))}
            <Link
              href="/api/cron"
              onClick={undefined}
              className="pointer-events-none whitespace-nowrap rounded-lg px-3 py-1.5 text-[10px] font-mono text-muted"
              aria-hidden
            >
              POST /api/cron · pipeline trigger
            </Link>
          </nav>
        </div>
      </div>
      <main className="mx-auto max-w-7xl px-4 py-5">{children}</main>
    </div>
  );
}
