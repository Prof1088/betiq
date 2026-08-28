import type { User } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { getSession } from "./session";

export async function currentUser(): Promise<
  (User & { profile: import("@prisma/client").Profile | null }) | null
> {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.sub },
    include: { profile: true },
  });
}

export async function requireUser(): Promise<
  User & { profile: import("@prisma/client").Profile | null }
> {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "Authentication required");
  return user;
}

/**
 * §40 Premium access control — server-side only:
 * authenticated user + ACTIVE subscription + not expired.
 * Admins bypass for internal review.
 */
export async function hasPremium(user: User): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  const sub = await prisma.subscription.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
      endDate: { gt: new Date() },
    },
    orderBy: { endDate: "desc" },
  });
  return Boolean(sub);
}

export async function requirePremium(): Promise<User> {
  const user = await requireUser();
  if (!(await hasPremium(user))) {
    throw new ApiError(402, "BetIQ Premium required. KSh 100 / 7 days.");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "Admin access required");
  return user;
}

/** Free-tier daily quota for AI analyses (§41: 3/day free). */
export async function freeQuotaLeft(userId: string): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = await prisma.aiMessage.count({
    where: {
      role: "user",
      createdAt: { gte: startOfDay },
      conversation: { userId },
    },
  });
  return Math.max(0, 3 - count);
}
