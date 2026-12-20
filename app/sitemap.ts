import type { MetadataRoute } from "next";
import { POPULAR_PAIR_SLUGS, SITE_URL } from "@/lib/seo-pairs";

// Homepage + the pre-rendered popular city pairs. Other valid pair URLs
// still work (rendered on first request) but stay out of the sitemap so
// crawlers spend their budget on the pages most likely to be searched.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.4 },
    ...POPULAR_PAIR_SLUGS.map((slug) => ({
      url: `${SITE_URL}/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
