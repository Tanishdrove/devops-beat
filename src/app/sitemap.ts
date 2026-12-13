import type { MetadataRoute } from "next";
import { TOOL_SEO } from "@/lib/seo/tools";
import { SITE_URL } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...TOOL_SEO.map((t) => ({
      url: `${SITE_URL}/tools/${t.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
