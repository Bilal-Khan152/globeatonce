import type { MetadataRoute } from "next";
import { POPULAR_PAIR_SLUGS, SITE_URL } from "@/lib/seo-pairs";

// Homepage, the app, privacy, and the pre-rendered popular city pairs. Other valid pair URLs
// still work (rendered on first request) but stay out of the sitemap so
// crawlers spend their budget on the pages most likely to be searched.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/app`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.4 },
    ...POPULAR_PAIR_SLUGS.map((slug) => ({
      url: `${SITE_URL}/${slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
