import { ok, fail } from "@/lib/api";
import { currentUser, hasPremium } from "@/lib/auth/guards";

export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return ok({ user: null, premium: false });
    return ok({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.profile?.fullName ?? null,
        referralCode: user.referralCode,
      },
      premium: await hasPremium(user),
    });
  } catch (e) {
    return fail(e);
  }
}
