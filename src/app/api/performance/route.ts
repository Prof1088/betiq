import { ok, fail } from "@/lib/api";
import {
  overallPerformance,
  performanceByConfidence,
  performanceByLeague,
  performanceByMarket,
  performanceByRisk,
} from "@/lib/services/performance-service";

export const dynamic = "force-dynamic";

/** GET /api/performance — §65 public transparency page data. */
export async function GET() {
  try {
    const [overall, byMarket, byConfidence, byRisk, byLeague] =
      await Promise.all([
        overallPerformance(),
        performanceByMarket(),
        performanceByConfidence(),
        performanceByRisk(),
        performanceByLeague(),
      ]);
    return ok({ overall, byMarket, byConfidence, byRisk, byLeague });
  } catch (e) {
    return fail(e);
  }
}
