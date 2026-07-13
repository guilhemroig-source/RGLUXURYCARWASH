import type { MetadataRoute } from "next";
import { BUSINESS } from "@/lib/business";

export default function robots(): MetadataRoute.Robots {
  const base = BUSINESS.url.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Zones privées / non pertinentes pour l'indexation
      disallow: ["/admin", "/espace", "/login", "/api"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
