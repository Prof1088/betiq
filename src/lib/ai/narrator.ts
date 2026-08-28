/**
 * AI narration layer. The LLM NEVER produces probabilities — it only
 * rephrases BetIQ-computed facts (§63, §73). No API key ⇒ callers fall back
 * to deterministic template explanations and everything still works.
 */
import { env } from "@/lib/env";

export const NARRATOR_GUARDRAILS = `You are the narrator inside BetIQ, an African football-intelligence product.
ABSOLUTE RULES:
1. Use ONLY numbers that appear in the supplied FACTS block. Never invent or alter probabilities, odds or statistics.
2. Never claim guaranteed wins, guaranteed profits, fixed matches, safe bets or risk-free outcomes. Banned words: guaranteed, sure win, fixed, 100%, risk-free, easy money.
3. You explain reasoning and uncertainty; you do not tell people to bet.
4. Keep answers under 180 words unless asked otherwise. Plain, confident, professional tone.`;

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
  ]);
}

/** Returns polished prose, or null when no provider configured / any failure. */
export async function narrate(
  system: string,
  userPrompt: string,
  maxTokens = 380
): Promise<string | null> {
  const cfg = env();
  if (cfg.AI_PROVIDER === "none" || !cfg.AI_API_KEY) return null;

  try {
    if (cfg.AI_PROVIDER === "openai") {
      const res = await withTimeout(
        fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cfg.AI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: cfg.AI_MODEL || "gpt-4o-mini",
            temperature: 0.3,
            max_tokens: maxTokens,
            messages: [
              { role: "system", content: system },
              { role: "user", content: userPrompt },
            ],
          }),
        }),
        9000
      );
      if (!res.ok) return null;
      const j = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      return j.choices?.[0]?.message?.content?.trim() || null;
    }

    if (cfg.AI_PROVIDER === "gemini") {
      const model = cfg.AI_MODEL || "gemini-3.6-flash";
      const res = await withTimeout(
        fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "x-goog-api-key": cfg.AI_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: "user", parts: [{ text: userPrompt }] }],
              generationConfig: {
                temperature: 0.3,
                maxOutputTokens: maxTokens,
              },
            }),
          }
        ),
        9000
      );
      if (!res.ok) return null;
      const j = (await res.json()) as {
        candidates?: {
          content?: { parts?: { text?: string }[] };
        }[];
      };
      const text =
        j.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim() || null;
      return text || null;
    }

    if (cfg.AI_PROVIDER === "anthropic") {
      const res = await withTimeout(
        fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "x-api-key": cfg.AI_API_KEY,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: cfg.AI_MODEL || "claude-3-5-haiku-latest",
            max_tokens: maxTokens,
            system,
            messages: [{ role: "user", content: userPrompt }],
          }),
        }),
        9000
      );
      if (!res.ok) return null;
      const j = (await res.json()) as { content?: { text?: string }[] };
      return j.content?.[0]?.text?.trim() || null;
    }
  } catch {
    return null;
  }
  return null;
}

export function aiConfigured(): boolean {
  const cfg = env();
  return cfg.AI_PROVIDER !== "none" && Boolean(cfg.AI_API_KEY);
}
