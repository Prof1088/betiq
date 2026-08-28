/** Landing page lower sections (§12). Server components — DB-optional. */
import Link from "next/link";
import {
  BrainCircuit, ShieldCheck, TrendingUp, Globe2, LineChart,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Card } from "@/components/ui/primitives";
import type { PerfBucket } from "@/lib/services/performance-service";
import { pct } from "@/lib/utils";

const STEPS = [
  { n: "01", t: "Collect", d: "Verified sports data from licensed providers" },
  { n: "02", t: "Analyze", d: "Statistical models + AI over engineered features" },
  { n: "03", t: "Score", d: "Probability · confidence · risk · potential value" },
  { n: "04", t: "Understand", d: "Plain-language explanation of every signal" },
];

const WHY = [
  { icon: BrainCircuit, title: "AI-powered analysis", d: "Two statistical models in an ensemble — the LLM only explains what the math found." },
  { icon: LineChart, title: "Statistical models", d: "Dixon-Coles Poisson goal modelling blended with form-weighted empirics." },
  { icon: ShieldCheck, title: "Risk scoring", d: "Model disagreement raises risk. We publish AVOID verdicts, not forced picks." },
  { icon: TrendingUp, title: "Transparent results", d: "Every prediction stored and settled publicly. Losses included." },
  { icon: Globe2, title: "African football coverage", d: "Kenya-first: KPL & CAF plus Europe's top leagues and expansion markets." },
];

export function HowSection() {
  return (
    <section id="how" className="border-t border-line bg-ink-900/40 py-14">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-2xl font-black text-white sm:text-3xl">HOW BETIQ WORKS</h2>
        <div className="mt-8 grid gap-3 sm:grid-cols-4">
          {STEPS.map((s) => (
            <Card key={s.n}>
              <p className="font-mono text-3xl font-black text-accent/30">{s.n}</p>
              <p className="mt-1 font-bold text-white">{s.t}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.d}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhySection() {
  return (
    <section className="border-y border-line bg-ink-900/40 py-14">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-2xl font-black text-white sm:text-3xl">WHY BETIQ</h2>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WHY.map((w) => (
            <Card key={w.title}>
              <w.icon size={20} className="text-accent" />
              <p className="mt-2 text-sm font-bold text-white">{w.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{w.d}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PerformanceSection({
  perf,
}: {
  perf: PerfBucket | null;
}) {
  const has = perf && perf.predictions > 0;
  return (
    <section id="performance" className="py-14">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-2xl font-black text-white sm:text-3xl">
          TRANSPARENT PERFORMANCE
        </h2>
        <p className="mt-2 text-center text-sm text-muted">
          Every prediction tracked and published. Always showing losses.
        </p>
        {has ? (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                [String(perf!.predictions), "Predictions"],
                [String(perf!.won), "Won"],
                [String(perf!.lost), "Lost"],
                [String(perf!.void), "Void"],
                [perf!.winRate != null ? pct(perf!.winRate) : "—", "Win rate"],
                [perf!.roi != null ? `${perf!.roi! > 0 ? "+" : ""}${perf!.roi}%` : "—", "ROI*"],
              ].map(([v, l]) => (
                <Card key={l as string} className="text-center">
                  <p className={`text-2xl font-black ${l === "Lost" ? "text-rose-400" : l === "Won" ? "text-accent" : "text-white"}`}>
                    {v}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">{l}</p>
                </Card>
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-muted">
              *ROI on settled selections with recorded odds. Historical performance never guarantees future results.
            </p>
          </>
        ) : (
          <Card className="mx-auto mt-8 max-w-md text-center text-sm text-muted">
            Performance statistics publish here as predictions settle.
          </Card>
        )}
        <p className="mt-6 text-center">
          <Link href="/performance" className="text-sm font-semibold text-accent hover:underline">
            See the full public record →
          </Link>
        </p>
      </div>
    </section>
  );
}
