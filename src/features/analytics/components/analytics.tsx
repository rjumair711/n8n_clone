"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { GoogleTagManager } from "@next/third-parties/google";
import {
  analyticsId,
  isMarketingPath,
  isTagManagerId,
  shouldLoadAnalytics,
} from "@/config/analytics";
import { initialiseConsent, resetPageView, sendPageView } from "../lib/gtag";
import { CookieBanner } from "./cookie-banner";

// gtag.js takes the same ?id= as gtm.js, so a bare GA4 id goes through the
// same component
const GTAG_SCRIPT_URL = "https://www.googletagmanager.com/gtag/js";

const AnalyticsLoader = ({ id }: { id: string }) => {
  const pathname = usePathname();
  const allowed = shouldLoadAnalytics(pathname);
  const tagManager = isTagManagerId(id);
  // Once loaded, the tag stays for the rest of the visit (a script cannot
  // be unloaded); a blocked page reached by client navigation then gets
  // no page view and no banner
  const [started, setStarted] = useState(false);

  // Consent defaults go into the dataLayer before the tag script exists
  useEffect(() => {
    if (!allowed || started) return;
    initialiseConsent(id, tagManager);
    setStarted(true);
  }, [allowed, started, id, tagManager]);

  // Runs after the GoogleTagManager scripts' own effects in the same
  // commit, so the first page view follows gtm.js in the dataLayer
  useEffect(() => {
    if (!started) return;
    if (allowed) sendPageView(tagManager);
    else resetPageView();
  }, [started, allowed, pathname, tagManager]);

  return (
    <>
      {started && (
        <GoogleTagManager gtmId={id} {...(tagManager ? {} : { gtmScriptUrl: GTAG_SCRIPT_URL })} />
      )}
      {allowed && pathname && <CookieBanner pathname={pathname} marketing={isMarketingPath(pathname)} />}
    </>
  );
};

/**
 * Google Analytics through Google Tag Manager, from the root layout. Renders
 * nothing without NEXT_PUBLIC_GTM_ID, on the self-hosted edition, or on a
 * blocked path (see ANALYTICS_BLOCKED_PATHS in src/config/analytics.ts).
 */
export const Analytics = () => (analyticsId ? <AnalyticsLoader id={analyticsId} /> : null);
