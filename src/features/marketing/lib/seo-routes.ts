// What search engines may read, for src/app/robots.ts and src/app/sitemap.ts.
// Pure, so it can be tested.

/** The public pages of the hosted site, as listed in the sitemap. */
export const PUBLIC_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/pricing", priority: 0.9 },
  { path: "/docs", priority: 0.8 },
  { path: "/about", priority: 0.6 },
  { path: "/contact", priority: 0.5 },
  { path: "/signup", priority: 0.7 },
  { path: "/login", priority: 0.3 },
  { path: "/terms", priority: 0.2 },
  { path: "/privacy", priority: 0.2 },
];

/**
 * Paths that are never worth indexing: the app behind the sign-in, one-time
 * pages, and the public URLs of customers' forms, chats and webhooks.
 */
export const PRIVATE_PATHS = [
  "/api/",
  "/monitoring",
  "/workflows",
  "/executions",
  "/credentials",
  "/settings",
  // The trial and upgrade page of a signed-in account
  "/upgrade",
  "/admin",
  "/approvals",
  "/chatbots",
  "/api-keys",
  "/support",
  "/templates",
  "/billing",
  "/managed-server/",
  "/forms/",
  "/chat/",
  "/forgot-password",
  "/reset-password",
  "/two-factor",
];

type RobotsRules = { rules: { userAgent: string; allow?: string; disallow: string | string[] }; sitemap?: string };

/**
 * robots.txt. A self-hosted server is someone's private instance and has no
 * marketing site, so nothing on it is offered to search engines.
 */
export const buildRobots = (appUrl: string, selfHosted: boolean): RobotsRules =>
  selfHosted
    ? { rules: { userAgent: "*", disallow: "/" } }
    : { rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS }, sitemap: `${appUrl}/sitemap.xml` };

/** sitemap.xml: the public pages, or none on a self-hosted server. */
export const buildSitemap = (appUrl: string, selfHosted: boolean) =>
  selfHosted
    ? []
    : PUBLIC_PAGES.map(({ path, priority }) => ({
        url: `${appUrl}${path === "/" ? "" : path}`,
        changeFrequency: "weekly" as const,
        priority,
      }));
