/**
 * AI Sports Assistant (§29). LLM (optional) only phrases the supplied FACTS;
 * without a key a deterministic template answers from the same facts.
 */
import { prisma } from "@/lib/db";
import { aiConfigured, narrate, NARRATOR_GUARDRAILS } from "./narrator";
import { buildFactBlock } from "./assistant-facts";

function section(factBlock: string, label: string): string {
  const re = new RegExp(
    `- ${label}[^\\n]*\\n([\\s\\S]*?)(?=\\n- |\\nUSER|$)`
  );
  return factBlock.match(re)?.[1]?.trim() ?? "";
}

export function templateAnswer(factBlock: string, question: string): string {
  const q = question.toLowerCase();

  if (/slip|weakest leg/.test(q)) {
    return "Paste your selections into the Slip Analyzer (one per line), e.g.\n\nArsenal Win\nLiverpool Over 1.5\nBarcelona Win\n\nI will score each leg, flag correlated picks and name the weakest one using current BetIQ intelligence.";
  }
  if (/strong|best signal|top pick/.test(q))
    return `Strongest current signals:\n${
      section(factBlock, "Strong signals") ||
      "No signals are published right now — the board updates as fixtures and odds land."
    }\n\nRemember: strong signal ≠ guaranteed outcome.`;
  if (/low.risk/.test(q))
    return `Lowest-risk intelligence right now:\n${
      section(factBlock, "Low-risk") ||
      "Nothing currently qualifies as low risk — BetIQ will say so rather than force picks."
    }`;
  if (/value/.test(q))
    return `Potential value = our model probability vs the market's implied probability (1 ÷ decimal odds).\nCurrent gaps:\n${
      section(factBlock, "Value") || "No clear gaps at the moment."
    }\n\nPotential value is NOT guaranteed profit.`;
  if (/avoid/.test(q))
    return "AVOID is a first-class verdict. When models disagree heavily, data is thin or volatility is high, BetIQ recommends no selection. Trusting the AVOID list is part of disciplined analysis.";
  if (/risk/.test(q))
    return "Risk scores (0–100) blend model disagreement, volatility, data quality, injuries and market uncertainty: LOW 0–29 · MODERATE 30–49 · HIGH 50–69 · VERY HIGH 70+. Risk and probability are different concepts.";
  if (/confiden/.test(q))
    return "Confidence measures how much the evidence supports the estimate — decisiveness, model agreement, data quality and sample size: VERY_LOW <50 · LOW 50–64 · MODERATE 65–74 · HIGH 75–84 · VERY_HIGH 85+. A high probability on thin data still earns low confidence.";
  if (/probabilit|how.*(work|model)|analy[s]e|analyze [a-z]+ vs/.test(q))
    return "Probabilities come from two statistical models fed by verified football data: a Dixon-Coles-corrected Poisson goal model and a form-weighted empirical model, blended in an ensemble (55/45). Disagreement between them raises risk instead of being hidden. AI never invents these numbers — it only explains them.";
  if (/perform|roi|record|results/.test(q))
    return `Engine track record: ${
      section(factBlock, "Engine") || "settling…"
    }. Full transparency including losses lives on the Results page.`;
  if (/premium|price|pay|mpesa/.test(q))
    return "BetIQ Premium is KSh 100 for 7 days via M-PESA STK Push. It unlocks full match intelligence, the Slip Analyzer, this Assistant, the Accumulator Builder and the complete daily board.";
  return `I can help you understand matches, probability, risk and value. Try “Analyze Arsenal vs Chelsea”, “Which matches have the strongest signals?” or “What does value mean?”. Current snapshot:\n${section(
    factBlock,
    "Strong"
  )}\n${section(factBlock, "Low-risk")}`;
}

export async function assistantAnswer(
  question: string,
  userId?: string | null,
  persist = false
): Promise<{ answer: string; mode: "llm" | "template"; conversationId?: string }> {
  const factBlock = await buildFactBlock(question);

  let answer = await narrate(
    NARRATOR_GUARDRAILS +
      "\nIf the FACTS cannot answer the question, reply that BetIQ doesn't have enough verified data to answer reliably.",
    factBlock,
    320
  );
  let mode: "llm" | "template" = "llm";
  if (!answer) {
    answer = templateAnswer(factBlock, question);
    mode = "template";
  }
  answer +=
    "\n\nAnalysis is informational, outcomes are uncertain, and no prediction is guaranteed.";

  if (persist && userId) {
    try {
      const conv = await prisma.aiConversation.create({
        data: { userId, title: question.slice(0, 60) },
      });
      await prisma.aiMessage.createMany({
        data: [
          { conversationId: conv.id, role: "user", content: question },
          {
            conversationId: conv.id,
            role: "assistant",
            content: answer,
            context: { mode } as never,
          },
        ],
      });
      return { answer, mode, conversationId: conv.id };
    } catch {
      /* persistence optional */
    }
  }

  return { answer, mode };
}
