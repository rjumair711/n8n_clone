// The app's light and dark theme. Pure (no React), so it can be tested.
//
// Only the signed-in pages have it. The public pages (marketing, sign-in,
// hosted forms) keep their own look: they get the class "public", which no
// style uses. The chat widget is not a page of this app at all.

/** Where the browser keeps the choice. */
export const THEME_STORAGE_KEY = "rxj-theme";

export const THEME_CHOICES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];
export const DEFAULT_THEME: ThemeChoice = "system";

/** The class of <html> on a page without the theme. */
export const PUBLIC_THEME = "public";
/** Every class the theme may put on <html> (globals.css). */
export const THEME_CLASSES = ["light", "dark", PUBLIC_THEME];

/** What is stored, or the default when that is nothing or not a choice. */
export const readThemeChoice = (stored: string | null | undefined): ThemeChoice =>
  THEME_CHOICES.find((choice) => choice === stored) ?? DEFAULT_THEME;

/**
 * The signed-in pages, each with everything under it. A new page of
 * src/app/(dashboard) must be added here (a test checks it).
 */
export const THEMED_PATHS: readonly string[] = [
  "/workflows",
  "/templates",
  "/chatbots",
  "/executions",
  "/approvals",
  "/credentials",
  "/support",
  "/api-keys",
  "/settings",
  "/admin",
  // Signed in, outside the dashboard's layout
  "/billing",
  "/upgrade",
  "/managed-server",
];

export const isThemedPath = (pathname: string | null | undefined): boolean =>
  !!pathname && THEMED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/**
 * Sets the class on <html>, for an inline script in <head>. next-themes has
 * the same script, but in <body>, where the browser may already have painted
 * a first white frame. Reads the address itself: a page that was built ahead
 * (a "not found" page) does not know it.
 */
export const getThemeScript = () => `(function () {
  var path = location.pathname, choice = null, theme = ${JSON.stringify(PUBLIC_THEME)};
  if (${JSON.stringify(THEMED_PATHS)}.some(function (p) { return path === p || path.indexOf(p + "/") === 0; })) {
    try { choice = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch (e) {}
    theme = choice === "light" || choice === "dark" ? choice
      : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.classList.add(theme);
})()`;
