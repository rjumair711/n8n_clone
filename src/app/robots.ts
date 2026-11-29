import type { MetadataRoute } from "next";
import { SELF_HOSTED } from "@/config/self-hosted";
import { getAppUrl } from "@/lib/app-url";
import { buildRobots } from "@/features/marketing/lib/seo-routes";

// /robots.txt (see src/features/marketing/lib/seo-routes.ts)
export default function robots(): MetadataRoute.Robots {
  return buildRobots(getAppUrl(), SELF_HOSTED);
}
