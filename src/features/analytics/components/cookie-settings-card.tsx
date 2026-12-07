"use client";

import { isAnalyticsEnabled } from "@/config/analytics";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CookieSettingsButton } from "./cookie-settings-button";

/**
 * Settings → Profile: change the analytics choice. Not shown when
 * analytics is off (no id, or the self-hosted edition).
 */
export const CookieSettingsCard = () => {
  if (!isAnalyticsEnabled) return null;

  return (
    <Card className="shadow-none">
      <CardContent className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium leading-none">Analytics cookies</p>
          <p className="text-sm text-muted-foreground">
            Google Analytics counts page visits when you allow it. It never gets your name, email,
            workflows or credentials. Change your choice at any time.
          </p>
        </div>
        <CookieSettingsButton className={buttonVariants({ variant: "outline", size: "sm" })} />
      </CardContent>
    </Card>
  );
};
