"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { SlipResultView } from "@/components/slip/result-view";
import type { SlipAnalysisResult } from "@/lib/ai/slip-analyzer";

const EXAMPLE = "Arsenal Win\nLiverpool Over 1.5\nBarcelona Win";

export default function SlipAnalyzerPage() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [result, setResult] = useState<SlipAnalysisResult | null>(null);

  async function analyze() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/slips/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (res.status === 402) {
        setPaywall(true);
        return;
      }
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Analysis failed");
      }
      setResult((await res.json()) as SlipAnalysisResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <h1 className="text-xl font-black text-white">BET SLIP ANALYZER</h1>
      <p className="mt-0.5 text-sm text-muted">
        Paste your selections — one per line. BetIQ scores every leg and names
        the weakest.
      </p>

      <Card className="mt-4">
        <textarea
          className="input-dark min-h-28 resize-y font-mono text-[13px]"
          placeholder={EXAMPLE}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => void analyze()} disabled={busy || text.trim().length < 5}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            {busy ? "ANALYZING…" : "ANALYZE SLIP"}
          </Button>
          {error && !paywall && <span className="text-xs text-rose-400">{error}</span>}
        </div>
      </Card>

      {paywall && (
        <Card className="mt-4 border-gold/40 bg-gold/5 text-center">
          <p className="font-black uppercase tracking-wide text-gold">PREMIUM INTELLIGENCE</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            The Slip Analyzer cross-references your legs against the live engine
            — probability, correlation and the weakest link.
          </p>
          <Link href="/premium" className="btn-accent mt-4">UNLOCK · KSh 100 / 7 DAYS</Link>
        </Card>
      )}

      {result && (
        <div className="mt-5">
          <SlipResultView r={result} />
        </div>
      )}
    </AppShell>
  );
}
