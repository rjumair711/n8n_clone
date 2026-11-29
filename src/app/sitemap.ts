import type { MetadataRoute } from "next";
import { SELF_HOSTED } from "@/config/self-hosted";
import { getAppUrl } from "@/lib/app-url";
import { buildSitemap } from "@/features/marketing/lib/seo-routes";

// /sitemap.xml (see src/features/marketing/lib/seo-routes.ts)
export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(getAppUrl(), SELF_HOSTED);
}
