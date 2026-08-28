import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/primitives";

export const metadata = {
  title: "How BetIQ Works",
  description:
    "Transparency first: how BetIQ collects data, runs statistical models, computes probability, confidence, risk and value — and tracks every result.",
};

const PIPELINE = [
  { n: "1", t: "Data collection", d: "Fixtures, results, team statistics, head-to-heads, injuries and odds come from licensed providers via a vendor-agnostic adapter layer. Only fields the provider actually supplies enter the system." },
  { n: "2", t: "Feature engineering", d: "Raw data becomes features: recent form, home/away splits, scoring and conceding rates, goal trends, head-to-head patterns, rest days when available." },
  { n: "3", t: "Statistical models", d: "Two independent models produce match estimates: a Dixon-Coles-corrected Poisson goal model, and a form-weighted empirical model." },
  { n: "4", t: "Ensemble & disagreement", d: "Models blend 55/45. When they disagree, the disagreement is measured and RAISES risk — it is never averaged away and called confident." },
  { n: "5", t: "Calibration", d: "Probabilities are checked against settled outcomes over time (Brier score) so the engine stays honest about its own accuracy." },
  { n: "6", t: "Confidence · risk · value", d: "Every estimate gets a confidence score (evidence strength), a risk score (uncertainty), and where odds exist, a Potential Value figure versus the market's implied probability." },
  { n: "7", t: "Verdicts incl. AVOID", d: "Strong / Moderate / Weak Signal or AVOID. AVOID is a real verdict: insufficient data, conflicting models or high volatility means we recommend no selection at all." },
  { n: "8", t: "AI explanation", d: "The LLM narrates only the structured facts above. It can never invent probabilities, statistics or odds. Without an AI key, template explanations ship instead." },
  { n: "9", t: "Tracking & settlement", d: "Every prediction is stored with its full feature snapshot and model version, then graded against verified results — publicly, losses included." },
];

export default function HowItWorksPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-black text-white sm:text-3xl">HOW BETIQ WORKS</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          No magic. No promises. This page explains exactly what happens between
          a football fixture and the intelligence you see on your screen —
          including what BetIQ deliberately refuses to do.
        </p>

        <div className="mt-6 space-y-3">
          {PIPELINE.map((s) => (
            <Card key={s.n}>
              <div className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-black text-accent">
                  {s.n}
                </span>
                <div>
                  <p className="font-bold text-white">{s.t}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.d}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="mt-6 border-accent/30">
          <p className="label-xs">WHAT BETIQ IS NOT</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
            <li>• Not a bookmaker — no bets accepted, no balances held, no winnings processed.</li>
            <li>• Not guaranteed — no prediction is ever guaranteed; football is uncertain.</li>
            <li>• Not a tipster service that always picks — sometimes the best call is AVOID.</li>
            <li>• Not a black box — every score on every prediction traces back to published features.</li>
          </ul>
        </Card>

        <p className="mt-6 text-center text-sm">
          <Link href="/performance" className="font-semibold text-accent hover:underline">
            Judge us by the public record →
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
