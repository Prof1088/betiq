/**
 * Scratch verification: Gemini narration end-to-end (deleted after use).
 * Requires AI_PROVIDER / AI_API_KEY / AI_MODEL env vars set before running.
 */
import { aiConfigured, narrate } from "./src/lib/ai/narrator";

async function main(): Promise<void> {
  console.log("aiConfigured:", aiConfigured());
  const out = await narrate(
    "You are the BetIQ narrator. Use ONLY numbers from the FACTS block. Under 40 words. Plain, professional tone.",
    "FACTS:\n- Arsenal 2.1 xG, Chelsea 0.9 xG\n- Arsenal win model probability: 62%\n\nWrite a one-sentence analysis.",
    120
  );
  console.log("NARRATOR OUTPUT:\n" + (out ?? "NULL — narrator returned null"));
}

void main();
