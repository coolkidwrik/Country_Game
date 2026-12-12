import type { MetadataRoute } from "next";
import { MODES, SITE } from "@/lib/site";

/** /sitemap.xml: the home page and one page per mode (challenge links are the same pages). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "monthly", priority: 1 },
    ...MODES.map((mode) => ({
      url: `${SITE.url}${mode.href}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
