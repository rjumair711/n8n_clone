// Google Analytics 4, loaded through Google Tag Manager, on the hosted app
// only. Pure (no React, no window), so it can be tested and imported from
// both the server and the browser.
//
// Off unless NEXT_PUBLIC_GTM_ID holds a valid id, and always off on the
// self-hosted edition (and so on managed private servers, which run the
// same image): nothing from someone's own server reaches RXJ's accounts.
// Decided when the app is built, like NEXT_PUBLIC_SELF_HOSTED.

import { SELF_HOSTED } from "./self-hosted";

type AnalyticsEnv = Record<string, string | undefined>;

/** A Tag Manager container (GTM-...) or a GA4 measurement id (G-...). */
export const ANALYTICS_ID_PATTERN = /^(?:GTM|G)-[A-Z0-9]+$/;

/**
 * The id to load, or null: unset, empty, invalid or self-hosted.
 * Takes the environment so tests can pass their own.
 */
export const readAnalyticsId = (env: AnalyticsEnv): string | null => {
  if (env.NEXT_PUBLIC_SELF_HOSTED === "true") return null;

  const id = env.NEXT_PUBLIC_GTM_ID?.trim() ?? "";

  return ANALYTICS_ID_PATTERN.test(id) ? id : null;
};

/** The warning to log at startup when the id is set but not used, or null. */
export const getAnalyticsWarning = (env: AnalyticsEnv): string | null => {
  const id = env.NEXT_PUBLIC_GTM_ID?.trim() ?? "";

  if (!id || env.NEXT_PUBLIC_SELF_HOSTED === "true") return null;
  if (ANALYTICS_ID_PATTERN.test(id)) return null;

  return "[RXJ] NEXT_PUBLIC_GTM_ID is not a Tag Manager id (GTM-...) or a GA4 measurement id (G-...), so analytics is off.";
};

// Written out in full on purpose: Next.js only replaces the literal
// `process.env.NEXT_PUBLIC_...`
export const analyticsId = readAnalyticsId({
  NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
  NEXT_PUBLIC_SELF_HOSTED: SELF_HOSTED ? "true" : undefined,
});

export const isAnalyticsEnabled = analyticsId !== null;

/** gtm.js for a container, gtag.js for a bare GA4 measurement id. */
export const isTagManagerId = (id: string) => id.startsWith("GTM-");

/**
 * Paths where analytics never loads, even with consent. Each entry is a
 * prefix: the path itself and everything under it.
 */
export const ANALYTICS_BLOCKED_PATHS: readonly string[] = [
  // Customers' public chat pages, framed by widget.js on other sites. The
  // visitors are theirs, not ours. (A route handler today, outside the
  // root layout, but listed so that never changes by accident.)
  "/chat",
  // Customers' public hosted forms, and the wait-for-form pages whose path
  // carries a resume token
  "/forms",
  // Not pages: JSON, files, webhook responses (served sandboxed), the
  // signed approve/reject pages of /api/approvals, Better Auth's
  // /api/auth/verify-email?token=... and /api/auth/reset-password/<token>
  "/api",
  "/widget.js",
  // Sentry's tunnel
  "/monitoring",
  // URLs that carry a secret: Better Auth sends the reset link to
  // /reset-password?token=..., and the two-factor step runs on a
  // half-signed-in session. /verify-email is not a page today (the link
  // goes to /api/auth/verify-email), listed in case one is added.
  "/reset-password",
  "/verify-email",
  "/two-factor",
];

const matchesPrefix = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export const isAnalyticsBlockedPath = (pathname: string) =>
  ANALYTICS_BLOCKED_PATHS.some((prefix) => matchesPrefix(pathname, prefix));

/**
 * Whether the tag loads on this path: the marketing pages, sign-up and
 * sign-in, and the signed-in app, never a blocked path, and never without
 * a valid id or on the self-hosted edition.
 */
export const shouldLoadAnalytics = (
  pathname: string | null | undefined,
  { id = analyticsId, selfHosted = SELF_HOSTED }: { id?: string | null; selfHosted?: boolean } = {}
): boolean => {
  if (selfHosted || !id || !ANALYTICS_ID_PATTERN.test(id)) return false;
  if (!pathname || !pathname.startsWith("/")) return false;

  return !isAnalyticsBlockedPath(pathname);
};

/**
 * The public marketing pages: the cookie banner uses their styles there
 * and the app theme everywhere else.
 */
export const MARKETING_PATHS: readonly string[] = [
  "/",
  "/pricing",
  "/docs",
  "/about",
  "/contact",
  "/terms",
  "/privacy",
];

export const isMarketingPath = (pathname: string | null | undefined) =>
  !!pathname && MARKETING_PATHS.includes(pathname.replace(/(.)\/+$/, "$1"));

// Campaign tags on links to RXJ. Set by whoever wrote the link, never a
// secret, and what GA4 reads the traffic source from.
const KEPT_QUERY_PARAMS = /^utm_(?:source|medium|campaign|term|content|id)$/;

/**
 * The address sent to Google as page_location / page_referrer: the query
 * string (which can hold checkout_id, signature, expires, token, ...) and
 * the fragment removed, ids in the path kept. Only utm_* campaign tags
 * stay. Null when it is not an http(s) URL.
 */
export const cleanPageUrl = (href: string | null | undefined): string | null => {
  if (!href) return null;

  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const kept = new URLSearchParams();
  url.searchParams.forEach((value, key) => {
    if (KEPT_QUERY_PARAMS.test(key)) kept.append(key, value);
  });
  const query = kept.toString();

  return `${url.origin}${url.pathname}${query ? `?${query}` : ""}`;
};

/** The localStorage key of the visitor's choice. */
export const CONSENT_STORAGE_KEY = "rxj.analytics-consent";

export type AnalyticsConsent = "granted" | "denied";

export const parseConsent = (value: string | null | undefined): AnalyticsConsent | null =>
  value === "granted" || value === "denied" ? value : null;
