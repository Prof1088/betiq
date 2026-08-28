/**
 * BetIQ database seed: plans, admin, settings.
 * Demo history & today's board populate through the worker/cron pipeline.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding BetIQ…");

  /* ── Plans (§3) ── */
  const free = await prisma.subscriptionPlan.upsert({
    where: { code: "FREE" },
    create: {
      code: "FREE",
      name: "Free",
      priceCents: 0,
      currency: "KES",
      durationDays: 0,
      features: [
        "Account + selected fixtures",
        "Limited statistics",
        "Selected AI analyses (3/day assistant)",
        "Public prediction results",
      ],
    },
    update: {},
  });
  const premium = await prisma.subscriptionPlan.upsert({
    where: { code: "PREMIUM_7D" },
    create: {
      code: "PREMIUM_7D",
      name: "BetIQ Premium",
      priceCents: 10000, // KSh 100
      currency: "KES",
      durationDays: 7,
      features: [
        "Full AI Match Intelligence",
        "Full daily AI board",
        "Confidence · risk · value scores",
        "AI Match Assistant",
        "Bet Slip Analyzer",
        "Accumulator Builder",
        "Watchlists + premium alerts",
        "Historical performance",
      ],
    },
    update: {},
  });
  void free; void premium;
  console.log("   ✓ plans");

  /* ── Admin (§45) ── */
  const adminEmail = process.env.ADMIN_EMAIL || "admin@betiq.co.ke";
  const adminPassword =
    process.env.ADMIN_PASSWORD ||
    `betiq-${Math.random().toString(36).slice(2, 10)}`;
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "ADMIN",
      ageConfirmedAt: new Date(),
      profile: { create: { fullName: "BetIQ Admin" } },
    },
    update: {},
  });
  if (!process.env.ADMIN_PASSWORD) {
    console.log(`   ⚠ generated admin password: ${adminPassword}`);
  }
  void admin;

  /* ── System settings (§69 defaults) ── */
  const settings: [string, unknown][] = [
    ["engine.minConfidence", 60],
    ["engine.minDataQuality", 60],
    ["board.maxStrongSignals", 12],
    ["board.publishAvoid", true],
    ["assistant.freeDailyQueries", 3],
    ["referral.rewardDays", 3],
  ];
  for (const [key, value] of settings) {
    await prisma.systemSetting.upsert({
      where: { key },
      create: { key, value: value as never },
      update: {},
    });
  }
  console.log("   ✓ system settings");

  console.log("🌱 Seed complete. Run `npm run worker` (or WORKER_RUN_ONCE=1)");
  console.log("   to sync fixtures and generate today's board.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
