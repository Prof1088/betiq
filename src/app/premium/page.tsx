import Link from "next/link";
import { Gem, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { PremiumCta } from "@/components/premium/premium-cta";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatKes } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "BetIQ Premium" };

const FEATURES = [
  "Full AI Match Intelligence on every fixture",
  "Complete daily AI board — all five sections",
  "Exact probability · confidence · risk · value scores",
  "AI Match Assistant (unlimited)",
  "Bet Slip Analyzer with weakest-leg detection",
  "Accumulator Builder with honest risk math",
  "Watchlists + premium alerts",
  "Historical engine performance & model tracking",
];

export default async function PremiumPage() {
  const user = await currentUser();
  const premium = user ? await hasPremium(user) : false;

  let activeSub = null;
  let payments: {
    id: string;
    amountCents: number;
    status: string;
    mpesaReceipt: string | null;
    initiatedAt: Date;
  }[] = [];
  if (user) {
    [activeSub, payments] = await Promise.all([
      prisma.subscription.findFirst({
        where: { userId: user.id, status: "ACTIVE", endDate: { gt: new Date() } },
        orderBy: { endDate: "desc" },
      }),
      prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { initiatedAt: "desc" },
        take: 5,
        select: {
          id: true,
          amountCents: true,
          status: true,
          mpesaReceipt: true,
          initiatedAt: true,
        },
      }),
    ]);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-lg">
        <div className="text-center">
          <Badge tone="gold"><Gem size={11} /> BETIQ PREMIUM</Badge>
          <h1 className="mt-3 text-3xl font-black text-white">Unlock the complete intelligence dashboard.</h1>
          <p className="mt-2 text-sm text-muted">
            One simple plan. Pay with M-PESA. Cancel by simply not renewing.
          </p>
        </div>

        {premium && activeSub ? (
          <Card className="mt-6 border-accent/50 text-center shadow-glow">
            <CheckCircle2 className="mx-auto text-accent" size={36} />
            <p className="mt-2 font-black uppercase tracking-wide text-accent">PREMIUM ACTIVE</p>
            <p className="mt-1 text-sm text-slate-200">
              Your access expires{" "}
              <strong>{activeSub.endDate.toDateString()}</strong>
            </p>
            <p className="mt-1 text-xs text-muted">
              Renew any time — an active subscription&apos;s new 7 days extend
              from your current expiry.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/picks" className="btn-outline !py-2.5 text-xs">OPEN BOARD</Link>
              <Link href="/slip-analyzer" className="btn-outline !py-2.5 text-xs">SLIP ANALYZER</Link>
            </div>
            {/* still allow extending */}
            <details className="mt-4 text-left">
              <summary className="cursor-pointer text-center text-xs font-semibold text-muted hover:text-white">
                Extend with another 7 days
              </summary>
              <div className="mt-3">
                <PremiumCta authenticated={Boolean(user)} />
              </div>
            </details>
          </Card>
        ) : (
          <Card className="mt-6 border-accent/40 shadow-glow">
            <p className="label-xs text-accent">BETIQ PREMIUM</p>
            <div className="mt-1 flex items-end gap-2">
              <span className="text-5xl font-black text-white">KSh 100</span>
              <span className="pb-1.5 text-sm font-semibold text-muted">/ 7 DAYS</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-200">
              {FEATURES.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-accent">✓</span> {f}
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <PremiumCta authenticated={Boolean(user)} />
            </div>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
              Secure STK Push via Safaricom M-PESA. Premium activates only after
              server-side payment confirmation — never from the browser.
            </p>
          </Card>
        )}

        {user && payments.length > 0 && (
          <>
            <h2 className="label-xs mt-8">PAYMENT HISTORY</h2>
            <Card className="mt-2 divide-y divide-line p-0">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <span className="font-bold text-slate-200">{formatKes(p.amountCents)}</span>
                  <span className="text-muted">{p.initiatedAt.toDateString()}</span>
                  <span
                    className={
                      p.status === "SUCCESS"
                        ? "font-bold text-accent"
                        : p.status === "PENDING"
                          ? "text-amber-400"
                          : "text-rose-400"
                    }
                  >
                    {p.status}{p.mpesaReceipt ? ` · ${p.mpesaReceipt}` : ""}
                  </span>
                </div>
              ))}
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
