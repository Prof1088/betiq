import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/how-it-works", "/performance", "/results", "/matches"],
        disallow: ["/api/", "/admin", "/dashboard", "/profile", "/slip-analyzer", "/assistant"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
