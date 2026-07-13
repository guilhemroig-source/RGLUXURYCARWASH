import type { MetadataRoute } from "next";
import { BUSINESS } from "@/lib/business";

// Pages publiques indexables. L'admin et l'espace membre sont exclus.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = BUSINESS.url.replace(/\/$/, "");
  return [
    {
      url: `${base}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/reservation`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
