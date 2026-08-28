import { z } from "zod";
import { ok, fail } from "@/lib/api";
import { prisma } from "@/lib/db";
import { requirePremium } from "@/lib/auth/guards";
import { analyzeSlip } from "@/lib/ai/slip-analyzer";

export const dynamic = "force-dynamic";

const schema = z.object({ text: z.string().min(3).max(2000) });

/** POST /api/slips/analyze { text } — §28 Bet Slip Analyzer (Premium). */
export async function POST(req: Request) {
  try {
    const user = await requirePremium();
    const { text } = schema.parse(await req.json());

    const analysis = await analyzeSlip(text);

    // persist every analyzed slip for user history
    const slip = await prisma.betSlip.create({
      data: {
        userId: user.id,
        rawText: text,
        score: analysis.slipScore ?? undefined,
        riskBand: analysis.riskBand ?? undefined,
        combinedProbability: analysis.combinedProbability ?? undefined,
        aiComment: analysis.comment,
        analysis: {
          correlationFlags: analysis.correlationFlags,
          weakestIndex: analysis.weakestIndex,
        } as never,
        selections: {
          create: analysis.legs.map((l, i) => ({
            text: l.text,
            strengthScore: l.strength ?? undefined,
            isWeakest: i === analysis.weakestIndex,
            riskNote: l.note,
          })),
        },
      },
    });

    return ok({ slipId: slip.id, ...analysis });
  } catch (e) {
    return fail(e);
  }
}
