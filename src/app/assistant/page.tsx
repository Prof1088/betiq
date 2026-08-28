"use client";

import { useState } from "react";
import { SendHorizonal, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const QUICK = [
  "Which matches today have the strongest signals?",
  "Show me low-risk opportunities",
  "What does value mean?",
  "Why do models disagree?",
];

export default function AssistantPage() {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "I'm the BetIQ assistant. I answer using structured engine data only — never invented statistics.\n\nAsk me about a match (\"Analyze Arsenal vs Chelsea\"), today's strongest signals, risk, confidence, value or your slip.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [quotaNote, setQuotaNote] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setMsgs((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question }),
      });
      if (res.status === 402) {
        setPaywall(true);
        return;
      }
      const j = (await res.json()) as {
        answer?: string;
        error?: string;
        remainingFreeQueries?: number | null;
      };
      if (!res.ok) throw new Error(j.error ?? "Request failed");
      setQuotaNote(
        typeof j.remainingFreeQueries === "number"
          ? `${j.remainingFreeQueries} free question(s) left today`
          : null
      );
      setMsgs((m) => [...m, { role: "assistant", content: j.answer ?? "…" }]);
    } catch (e) {
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          content:
            e instanceof Error ? e.message : "Something went wrong. Try again.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <h1 className="text-xl font-black text-white">AI MATCH ASSISTANT</h1>
      <p className="mt-0.5 text-sm text-muted">
        Grounded in BetIQ&apos;s statistical engine — it explains, it never
        invents numbers.
      </p>

      <Card className="mt-4 flex h-[60vh] flex-col p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {msgs.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "ml-auto bg-accent/15 text-slate-100"
                  : "bg-white/5 text-slate-300"
              }`}
            >
              {m.content}
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 size={14} className="animate-spin text-accent" />
              Reading the engine…
            </div>
          )}
          {paywall && (
            <div className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-center text-sm">
              <p className="font-bold text-gold">Free limit reached</p>
              <p className="mt-1 text-muted">Unlimited questions with Premium.</p>
              <a href="/premium" className="btn-accent mt-2 inline-block !py-2 text-xs">
                GET PREMIUM · KSh 100
              </a>
            </div>
          )}
        </div>

        <div className="border-t border-line p-3">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {QUICK.map((q) => (
              <button
                key={q}
                onClick={() => void ask(q)}
                disabled={busy}
                className="whitespace-nowrap rounded-full border border-line px-3 py-1 text-[11px] text-muted transition hover:border-accent hover:text-accent"
              >
                {q}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              className="input-dark flex-1"
              placeholder='Try: "Analyze Arsenal vs Chelsea"'
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" disabled={busy} aria-label="Send">
              <SendHorizonal size={17} />
            </Button>
          </form>
          {quotaNote && (
            <p className="mt-1.5 text-right text-[10px] text-muted">{quotaNote}</p>
          )}
        </div>
      </Card>

      <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
        The assistant narrates BetIQ-computed facts. Probabilities always come
        from the statistical models — never from an LLM.
      </p>
    </AppShell>
  );
}
