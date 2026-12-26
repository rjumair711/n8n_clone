"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { readThemeChoice } from "@/config/theme";
import { THEME_OPTIONS } from "./theme-options";

const noChanges = () => () => {};

/** Settings → Profile: light, dark or the system's theme, for this browser. */
export const ThemeCard = () => {
  const { theme, setTheme } = useTheme();
  // The server does not know the choice: none is marked until the browser does
  const inBrowser = useSyncExternalStore(noChanges, () => true, () => false);

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <p id="theme-label" className="text-sm font-medium leading-none">Theme</p>
          <p className="text-sm text-muted-foreground">
            How RXJ looks in this browser. System follows your device.
          </p>
        </div>
        <RadioGroup
          aria-labelledby="theme-label"
          value={inBrowser ? readThemeChoice(theme) : ""}
          onValueChange={setTheme}
          className="grid-cols-1 sm:grid-cols-3"
        >
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <Label
              key={value}
              htmlFor={`theme-${value}`}
              className="flex cursor-pointer items-center gap-3 rounded-md border p-3 font-normal hover:bg-accent/50 has-[[data-state=checked]]:border-primary"
            >
              <RadioGroupItem id={`theme-${value}`} value={value} />
              <Icon className="size-4 text-muted-foreground" aria-hidden />
              {label}
            </Label>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  );
};
