/** Landing page: pricing + responsible gambling (§3, §12, §54). */
import Link from "next/link";
import { Card } from "@/components/ui/primitives";

const PREMIUM_FEATURES = [
  "Full AI match intelligence",
  "Complete daily AI board",
  "Confidence · risk · value scores",
  "Slip Analyzer + AI Assistant",
  "Accumulator Builder",
  "Watchlists & premium alerts",
];

export function PricingSection() {
  return (
    <section id="pricing" className="border-t border-line bg-ink-900/40 py-14">
      <div className="mx-auto max-w-4xl px-4">
        <h2 className="text-center text-2xl font-black text-white sm:text-3xl">PRICING</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card className="flex flex-col">
            <p className="label-xs">FREE</p>
            <p className="mt-2 text-4xl font-black text-white">KSh 0</p>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              {["Account + selected fixtures", "Limited statistics", "Selected free analyses", "Public results"].map((f) => (
                <li key={f} className="flex gap-2"><span className="text-accent">✓</span>{f}</li>
              ))}
            </ul>
            <Link href="/register" className="btn-outline mt-6 w-full">CREATE ACCOUNT</Link>
          </Card>

          <Card className="relative flex flex-col border-accent/60 shadow-glow">
            <span className="chip absolute -top-2 right-4 bg-gold text-ink-900">MOST POPULAR</span>
            <p className="label-xs text-accent">BETIQ PREMIUM</p>
            <p className="mt-2 text-4xl font-black text-accent">KSh 100</p>
            <p className="text-sm font-semibold text-muted">7 days access</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-200">
              {PREMIUM_FEATURES.map((f) => (
                <li key={f} className="flex gap-2"><span className="text-accent">✓</span>{f}</li>
              ))}
            </ul>
            <Link href="/premium" className="btn-accent mt-auto w-full !pt-3.5 !pb-3.5">
              GET PREMIUM · PAY WITH M-PESA
            </Link>
          </Card>
        </div>
        <p className="mt-4 text-center text-[11px] text-muted">
          Secure payment via Safaricom M-PESA STK Push. Subscription activates
          only after server-side payment confirmation.
        </p>
      </div>
    </section>
  );
}

export function ResponsibleGamblingSection() {
  return (
    <section className="py-12">
      <div className="mx-auto max-w-3xl px-4 text-center">
        <span className="chip bg-rose-500/15 text-rose-300">18+ RESPONSIBLE USE</span>
        <h2 className="mt-3 text-xl font-bold text-white">Play smart. Think first.</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          BetIQ provides sports analysis for information only. It is not a
          bookmaker and does not accept bets. No prediction is guaranteed.
          Gambling involves financial risk — never bet money you cannot afford
          to lose, never chase losses, and take breaks. Betting should never be
          treated as a source of income.
        </p>
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-line py-8 text-center text-xs text-muted">
      <p className="font-black tracking-tight text-white">
        Bet<span className="text-accent">IQ</span>
      </p>
      <p className="mt-3">AI SPORTS INTELLIGENCE · DON&apos;T GUESS. ANALYZE.</p>
      <p className="mt-2">© {new Date().getFullYear()} BetIQ · Nairobi, Kenya</p>
    </footer>
  );
}
