// Browser side of analytics: the dataLayer, Consent Mode v2 and the
// visitor's stored choice. Nothing here sends personal data: no email,
// name, user, workspace or workflow ids or names ever go into the
// dataLayer, only page addresses cleaned by cleanPageUrl.
//
// Custom events (sign_up, purchase, ...) are not sent yet. When they are,
// push them with pushEvent below, and keep account details out of them.

import {
  CONSENT_STORAGE_KEY,
  cleanPageUrl,
  parseConsent,
  type AnalyticsConsent,
} from "@/config/analytics";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

// gtag() must push the `arguments` object itself: Tag Manager only reads
// consent and config commands in that shape
function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

/** A plain dataLayer message, for GTM triggers (Custom Event). */
export const pushEvent = (data: Record<string, string | number | boolean | null>) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(data);
};

export const readStoredConsent = (): AnalyticsConsent | null => {
  try {
    return parseConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    // Storage blocked (private mode, a sandbox): ask again next time
    return null;
  }
};

export const storeConsent = (choice: AnalyticsConsent) => {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // The choice still applies to this page
  }
};

// Advertising is never used: these stay denied whatever the visitor picks
const ADS_DENIED = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

let initialised = false;

/**
 * Before the tag script: everything denied by default, then the stored
 * choice if there is one. Runs once per page load (React's development
 * mode runs effects twice).
 */
export const initialiseConsent = (id: string, tagManager: boolean) => {
  if (initialised) return;
  initialised = true;

  gtag("consent", "default", {
    ...ADS_DENIED,
    analytics_storage: "denied",
    wait_for_update: 500,
  });

  const stored = readStoredConsent();
  if (stored) gtag("consent", "update", { ...ADS_DENIED, analytics_storage: stored });

  // The cleaned address, already in the data model when the container's
  // Initialization trigger fires (its Google tag reads page_location from
  // a Data Layer Variable). sendPageView updates it on every page.
  pushEvent({
    page_location: cleanPageUrl(window.location.href),
    page_referrer: cleanPageUrl(document.referrer) ?? "",
  });

  // A bare GA4 id loads gtag.js, which needs the config command. Page
  // views are sent by sendPageView, with the cleaned address.
  if (!tagManager) {
    gtag("js", new Date());
    gtag("config", id, { send_page_view: false });
  }
};

/** The visitor's choice from the banner: stored, then applied. */
export const updateConsent = (choice: AnalyticsConsent) => {
  storeConsent(choice);
  gtag("consent", "update", { ...ADS_DENIED, analytics_storage: choice });

  if (choice === "denied") removeAnalyticsCookies();
};

// Withdrawn consent: drop the _ga cookies set while it was given. They are
// set on the site's domain or a parent of it.
const removeAnalyticsCookies = () => {
  try {
    const names = document.cookie
      .split(";")
      .map((part) => part.split("=")[0]?.trim())
      .filter((name): name is string => !!name && /^_ga(?:_|$)/.test(name));
    const parts = window.location.hostname.split(".");
    const domains = parts.map((_, index) => parts.slice(index).join(".")).filter((domain) => domain.includes("."));

    for (const name of names) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
      for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
    }
  } catch {
    // Nothing to remove
  }
};

let lastLocation: string | null = null;

/** Forgets the last page, so returning to it counts again. */
export const resetPageView = () => {
  lastLocation = null;
};

/**
 * One page view, with the address cleaned (no query string, no fragment).
 * Through Tag Manager it is a dataLayer event that the container's GA4
 * tag sends; with a bare GA4 id it is sent with gtag directly.
 */
export const sendPageView = (tagManager: boolean) => {
  const location = cleanPageUrl(window.location.href);
  if (!location || location === lastLocation) return;

  const referrer = lastLocation ?? cleanPageUrl(document.referrer) ?? "";
  lastLocation = location;

  const page = { page_location: location, page_referrer: referrer, page_path: window.location.pathname };

  // Every later hit of the Google tag uses these too
  gtag("set", { page_location: location, page_referrer: referrer });

  if (tagManager) pushEvent({ event: "rxj_page_view", ...page });
  else gtag("event", "page_view", page);
};

// The footer and Settings → Profile reopen the banner with this
export const OPEN_COOKIE_SETTINGS_EVENT = "rxj:cookie-settings";

export const openCookieSettings = () => {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
};
