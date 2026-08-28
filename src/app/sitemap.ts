import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? "http://localhost:3000";

  const statics: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/how-it-works`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/performance`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/results`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/fixtures`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/register`, changeFrequency: "yearly", priority: 0.4 },
  ];

  let matches: MetadataRoute.Sitemap = [];
  try {
    const rows = await prisma.fixture.findMany({
      where: {
        kickoffAt: { gte: new Date(Date.now() - 86400000) },
        status: { in: ["SCHEDULED", "LIVE", "FINISHED"] },
      },
      orderBy: { kickoffAt: "desc" },
      take: 200,
      select: { id: true, updatedAt: true, kickoffAt: true },
    });
    matches = rows.map((f) => ({
      url: `${base}/matches/${f.id}`,
      lastModified: f.updatedAt,
      changeFrequency: "hourly",
      priority: 0.5,
    }));
  } catch {
    /* db not ready */
  }

  return [...statics, ...matches];
}
