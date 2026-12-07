"use client";

import { isAnalyticsEnabled } from "@/config/analytics";
import { openCookieSettings } from "../lib/gtag";

/**
 * Reopens the cookie banner, to change the analytics choice. Renders
 * nothing when analytics is off (no id, or self-hosted).
 */
export const CookieSettingsButton = ({
  className,
  children = "Cookie settings",
}: {
  className?: string;
  children?: React.ReactNode;
}) =>
  isAnalyticsEnabled ? (
    <button type="button" onClick={openCookieSettings} className={className}>
      {children}
    </button>
  ) : null;
