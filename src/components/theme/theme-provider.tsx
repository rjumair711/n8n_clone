"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useLayoutEffect, type ReactNode } from "react";
import {
  DEFAULT_THEME,
  isThemedPath,
  PUBLIC_THEME,
  THEME_CLASSES,
  THEME_STORAGE_KEY,
} from "@/config/theme";

// next-themes sets the class after the new page is painted. Going from a
// public page to the app (or back) must not show a frame of the other look.
const ThemeOnNavigation = ({ themed }: { themed: boolean }) => {
  const { resolvedTheme } = useTheme();
  const theme = themed ? resolvedTheme : PUBLIC_THEME;

  useLayoutEffect(() => {
    if (!theme) return;
    const { classList } = document.documentElement;
    classList.remove(...THEME_CLASSES);
    classList.add(theme);
  }, [theme]);

  return null;
};

/**
 * Light, dark or the system's theme, on the signed-in pages only. The
 * choice is in localStorage; the script in the layout's <head> sets the
 * class on <html> before anything is painted (getThemeScript).
 */
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const themed = isThemedPath(usePathname());

  return (
    <NextThemesProvider
      attribute="class"
      storageKey={THEME_STORAGE_KEY}
      themes={THEME_CLASSES}
      defaultTheme={DEFAULT_THEME}
      enableSystem
      // globals.css sets color-scheme with the class, so public pages keep theirs
      enableColorScheme={false}
      forcedTheme={themed ? undefined : PUBLIC_THEME}
      disableTransitionOnChange
    >
      <ThemeOnNavigation themed={themed} />
      {children}
    </NextThemesProvider>
  );
};
