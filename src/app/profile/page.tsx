import Link from "next/link";
import { redirect } from "next/navigation";
import { Gem, Copy, LogOut } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { maskPhone, formatKes } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const [premium, sub, payments, refStats, prefs] = await Promise.all([
    hasPremium(user),
    prisma.subscription.findFirst({
      where: { userId: user.id },
      orderBy: { endDate: "desc" },
      include: { plan: true },
    }),
    prisma.payment.findMany({
      where: { userId: user.id },
      orderBy: { initiatedAt: "desc" },
      take: 5,
    }),
    prisma.referral.count({ where: { referrerId: user.id, convertedAt: { not: null } } }),
    prisma.notificationPreference.findUnique({ where: { userId: user.id } }),
  ]);

  const shareUrl = `${process.env.APP_URL ?? ""}/register?ref=${user.referralCode}`;

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-white">PROFILE</h1>
        <form
          action={async () => {
            "use server";
            const { destroySession } = await import("@/lib/auth/session");
            await destroySession();
            redirect("/");
          }}
        >
          <button className="btn-outline !px-4 !py-2 text-xs" type="submit">
            <LogOut size={14} /> Sign out
          </button>
        </form>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Card>
          <p className="label-xs">ACCOUNT</p>
          <dl className="mt-2 space-y-1.5 text-sm">
            <Row k="Name" v={user.profile?.fullName || "—"} />
            <Row k="Email" v={user.email} />
            <Row k="M-PESA" v={maskPhone(user.phone) || "Not set"} />
            <Row k="Currency / TZ" v={`${user.profile?.currency ?? "KES"} · ${user.profile?.timezone ?? "Africa/Nairobi"}`} />
          </dl>
        </Card>

        <Card>
          <p className="label-xs">SUBSCRIPTION</p>
          <div className="mt-2 flex items-center gap-2">
            {premium ? (
              <>
                <Badge tone="gold"><Gem size={11} /> PREMIUM</Badge>
                <span className="text-sm text-slate-200">
                  expires {sub?.endDate?.toDateString()}
                </span>
              </>
            ) : (
              <>
                <Badge tone="slate">FREE</Badge>
                <Link href="/premium" className="text-sm font-semibold text-accent hover:underline">
                  Upgrade — KSh 100 / 7 days →
                </Link>
              </>
            )}
          </div>
          {payments.length > 0 && (
            <dl className="mt-3 space-y-1 text-xs">
              {payments.map((p) => (
                <Row
                  key={p.id}
                  k={p.initiatedAt.toDateString()}
                  v={`${formatKes(p.amountCents)} · ${p.status}`}
                />
              ))}
            </dl>
          )}
        </Card>

        <Card>
          <p className="label-xs">REFER &amp; EARN (+3 PREMIUM DAYS)</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Share your code. When a friend joins and buys Premium, you get{" "}
            <strong className="text-accent">+3 days</strong> automatically.
          </p>
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-ink-800 px-3 py-2">
            <code className="flex-1 truncate font-mono text-sm font-bold text-accent">
              {user.referralCode}
            </code>
            <Copy
              size={15}
              className="shrink-0 cursor-pointer text-muted hover:text-white"
              onClick={undefined}
            />
          </div>
          <p className="mt-2 break-all text-[10px] text-muted">{shareUrl}</p>
          <p className="mt-1 text-xs text-muted">
            Converted referrals: <strong className="text-accent">{refStats}</strong>
          </p>
        </Card>

        <Card>
          <p className="label-xs">NOTIFICATION PREFERENCES</p>
          <ul className="mt-2 space-y-1 text-sm">
            <Row k="Daily AI board" v={prefs?.notifyDailyBoard ? "On" : "Off"} />
            <Row k="Strong signal alerts" v={prefs?.notifyStrongSignal ? "On" : "Off"} />
            <Row k="Value alerts" v={prefs?.notifyValueAlert ? "On" : "Off"} />
            <Row k="Result settlements" v={prefs?.notifyResultSettled ? "On" : "Off"} />
            <Row k="Subscription expiry" v={prefs?.notifySubscriptionExpiry ? "On" : "Off"} />
          </ul>
          <p className="mt-2 text-[10px] text-muted">
            In-app now; web-push, SMS &amp; WhatsApp channels land in a later phase.
          </p>
        </Card>

        {(user.role === "ADMIN") && (
          <Card className="border-gold/40 sm:col-span-2">
            <p className="label-xs text-gold">ADMINISTRATION</p>
            <Link href="/admin" className="btn-outline mt-2 !py-2 text-xs">
              OPEN ADMIN DASHBOARD →
            </Link>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="truncate font-semibold text-slate-200">{v}</dd>
    </div>
  );
}
