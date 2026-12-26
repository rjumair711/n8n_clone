// Run by themeChecks.ts in its own process: the HTML the server sends with
// the theme provider, for a signed-in page, a marketing page and a form.

import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "@/components/theme/theme-provider";

const { createElement } = React;
// tsx compiles JSX to React.createElement; Next.js needs no import for it
Object.assign(globalThis, { React });

const page = (pathname: string) =>
  renderToStaticMarkup(
    createElement(PathnameContext.Provider, { value: pathname }, createElement(ThemeProvider, null, "page")),
  );

console.log(JSON.stringify({ app: page("/workflows"), marketing: page("/"), form: page("/forms/x") }));
