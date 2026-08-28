/** Landing nav + hero (§11). */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { MatchCard, type MatchCardData } from "@/components/match/match-card";
import { Card } from "@/components/ui/primitives";

export function LandingHero({ sampleCards }: { sampleCards: MatchCardData[] }) {
  return (
    <>
      <header className="border-b border-line bg-ink-900/70 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/"><Logo /></Link>
          <nav className="hidden items-center gap-6 text-sm text-muted md:flex">
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#performance" className="hover:text-white">Performance</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-200 hover:text-accent">
              Sign in
            </Link>
            <Link href="/register" className="btn-accent !px-4 !py-2 text-xs">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(0,230,118,0.10),transparent)]" />
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-16 text-center md:pt-24">
          <span className="chip mx-auto bg-accent-soft text-accent">
            AI Sports Intelligence · Kenya 🇰🇪
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-6xl">
            DON&apos;T GUESS.
            <br />
            <span className="text-accent">ANALYZE.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
            BetIQ uses football data, statistical models and AI to help you
            understand matches, probability and risk before you make your own
            decision.
          </p>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent/80">
            DATA → AI → PROBABILITY → RISK → INTELLIGENCE
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="#pricing" className="btn-accent w-full sm:w-auto">
              GET 7 DAYS FOR KSh 100 <ArrowRight size={16} />
            </Link>
            <Link href="/dashboard" className="btn-outline w-full sm:w-auto">
              EXPLORE FREE
            </Link>
          </div>

          <Card className="mx-auto mt-12 max-w-3xl text-left">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <p className="label-xs">BetIQ Match Intelligence</p>
              <span className="chip bg-accent-soft text-accent">LIVE ENGINE</span>
            </div>
            <div className="grid grid-cols-3 gap-3 py-4 text-center">
              {[["87/100", "Intel Score"], ["84%", "AI Confidence"], ["LOW", "Risk"]].map(([v, l]) => (
                <div key={l}>
                  <p className="text-2xl font-black text-accent">{v}</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">{l}</p>
                </div>
              ))}
            </div>
            {sampleCards.length > 0 ? (
              <div className="grid gap-2.5 border-t border-line pt-4 sm:grid-cols-3">
                {sampleCards.map((c) => (
                  <MatchCard key={c.fixtureId} data={c} locked />
                ))}
              </div>
            ) : (
              <p className="border-t border-line pt-4 text-center text-xs text-muted">
                Today&apos;s strongest signals appear here once the daily pipeline runs.
              </p>
            )}
          </Card>
        </div>
      </section>
    </>
  );
}
