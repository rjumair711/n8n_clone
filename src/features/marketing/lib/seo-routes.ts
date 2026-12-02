// What search engines may read, for src/app/robots.ts and src/app/sitemap.ts.
// Pure, so it can be tested.

import { LEGAL } from "./legal-content";

type ChangeFrequency = "weekly" | "monthly" | "yearly";

/** The public pages of the hosted site, as listed in the sitemap. */
export const PUBLIC_PAGES: { path: string; priority: number; changeFrequency: ChangeFrequency; legal?: boolean }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "monthly" },
  { path: "/docs", priority: 0.8, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly", legal: true },
  { path: "/signup", priority: 0.7, changeFrequency: "monthly" },
  { path: "/login", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly", legal: true },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly", legal: true },
];

/**
 * The date the Terms, Privacy and Contact words last changed (LEGAL.updated,
 * "21 November 2026"), or null when it cannot be read. Only these pages get
 * a lastModified: the others change with every release, and a date that is
 * not true makes search engines ignore the field.
 */
export const legalLastModified = (updated: string = LEGAL.updated): Date | null => {
  const date = new Date(`${updated} 00:00:00 UTC`);
  return Number.isNaN(date.getTime()) ? null : date;
};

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
    : PUBLIC_PAGES.map(({ path, priority, changeFrequency, legal }) => {
        const lastModified = legal ? legalLastModified() : null;

        return {
          url: `${appUrl}${path === "/" ? "" : path}`,
          changeFrequency,
          priority,
          ...(lastModified ? { lastModified } : {}),
        };
      });
