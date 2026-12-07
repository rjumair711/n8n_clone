"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { AnalyticsConsent } from "@/config/analytics";
import {
  OPEN_COOKIE_SETTINGS_EVENT,
  readStoredConsent,
  updateConsent,
} from "../lib/gtag";

// The workflow editor: its zoom controls sit bottom left and the minimap
// (150 px high, 15 px from the edge) bottom right, so the banner goes
// above the minimap there
const EDITOR_PATH = /^\/workflows\/[^/]+\/?$/;

/**
 * "Accept analytics" / "Decline", shown until the visitor picks one and
 * again from "Cookie settings". Not modal: the page stays usable, and
 * analytics_storage stays denied until Accept.
 */
export const CookieBanner = ({
  pathname,
  marketing,
}: {
  pathname: string;
  marketing: boolean;
}) => {
  // undefined until localStorage has been read in the browser
  const [choice, setChoice] = useState<AnalyticsConsent | null | undefined>(undefined);
  const [reopened, setReopened] = useState(false);
  const acceptRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setChoice(readStoredConsent());

    const open = () => setReopened(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
  }, []);

  // Opened from a "Cookie settings" link: move focus to it
  useEffect(() => {
    if (reopened) acceptRef.current?.focus();
  }, [reopened]);

  if (choice === undefined || (choice !== null && !reopened)) return null;

  const decide = (value: AnalyticsConsent) => {
    updateConsent(value);
    setChoice(value);
    setReopened(false);
  };

  const editor = EDITOR_PATH.test(pathname);
  const current =
    choice === "granted" ? "You allowed analytics." : choice === "denied" ? "You declined analytics." : null;

  return (
    <section
      role="region"
      aria-label="Cookie settings"
      aria-describedby="rxj-cookie-text"
      className={cn(
        "fixed inset-x-4 bottom-4 z-40 sm:left-auto sm:right-4 sm:max-w-sm",
        editor && "bottom-[184px]",
        "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300",
        marketing
          ? "mkt rounded-2xl border border-m-line bg-m-raised p-5 text-m-fg shadow-[var(--m-shadow)]"
          : "rounded-xl border bg-background p-4 text-foreground shadow-lg",
      )}
    >
      <p id="rxj-cookie-text" className={cn("text-sm leading-relaxed", marketing ? "text-m-muted" : "text-muted-foreground")}>
        {current ? `${current} ` : ""}
        We use Google Analytics to count visits and see which pages help. No account details, no
        advertising, and nothing is stored until you accept.{" "}
        <Link
          href="/privacy#analytics"
          className={cn("underline underline-offset-2", marketing ? "text-m-fg" : "text-foreground")}
        >
          Privacy policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {marketing ? (
          <>
            <button
              ref={acceptRef}
              type="button"
              onClick={() => decide("granted")}
              className="rounded-full bg-m-fg px-4 py-2 text-sm font-medium text-m-bg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m-focus)]"
            >
              Accept analytics
            </button>
            <button
              type="button"
              onClick={() => decide("denied")}
              className="rounded-full border border-m-line px-4 py-2 text-sm font-medium text-m-fg transition-colors hover:bg-m-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m-focus)]"
            >
              Decline
            </button>
          </>
        ) : (
          <>
            <Button ref={acceptRef} size="sm" onClick={() => decide("granted")}>
              Accept analytics
            </Button>
            <Button size="sm" variant="outline" onClick={() => decide("denied")}>
              Decline
            </Button>
          </>
        )}
      </div>
    </section>
  );
};
