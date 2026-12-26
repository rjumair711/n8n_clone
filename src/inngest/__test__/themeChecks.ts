// The light and dark theme: the saved choice, which pages have it, and the
// contrast of the colours. Part of testCoreNodes.ts; also runs alone, in
// seconds: npx tsx --conditions=react-server src/inngest/__test__/themeChecks.ts

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { getThemeScript, isThemedPath, readThemeChoice, THEME_STORAGE_KEY } from "@/config/theme";

type Test = (name: string, fn: () => unknown) => Promise<void>;

const scriptIn = (html: string) => {
  const script = html.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, "the theme script is in the page's HTML");
  return script;
};

/** The class an inline script gives <html>, before React starts. */
const firstClass = (script: string, stored: string | null, systemDark: boolean, pathname = "") => {
  const matchMedia = () => ({ matches: systemDark });
  const classes = new Set<string>();
  const asked: string[] = [];
  runInNewContext(script, {
    document: {
      documentElement: {
        classList: {
          add: (...names: string[]) => names.forEach((name) => classes.add(name)),
          remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
        },
        style: {},
      },
    },
    localStorage: {
      getItem: (key: string) => {
        asked.push(key);
        return stored;
      },
    },
    location: { pathname },
    matchMedia,
    window: { matchMedia },
  });
  assert.ok(asked.every((key) => key === THEME_STORAGE_KEY));
  return [...classes].join(" ");
};

// ------------------------------------------------------------ contrast
type Rgb = [number, number, number];

const oklch = (l: number, c: number, h: number): Rgb => {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (value: number) => {
    const v = Math.min(1, Math.max(0, value));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  };
  return [
    clamp(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    clamp(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    clamp(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  ];
};
const over = (top: Rgb, bottom: Rgb, alpha: number) =>
  top.map((value, i) => value * alpha + bottom[i] * (1 - alpha)) as Rgb;
const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
const tokensOf = (css: string, selector: string) => {
  const block = css.match(new RegExp(`^${selector.replace(".", "\\.")} \\{([\\s\\S]*?)^\\}`, "m"))?.[1];
  assert.ok(block, selector);
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g)].map(
      ([, name, l, c, h]) => [name, oklch(Number(l), Number(c), Number(h))] as const,
    ),
  );
};

export const themeChecks = async (test: Test) => {
  await test("theme: the saved choice is used before the page is painted", () => {
    // React's own build has no contexts under --conditions=react-server
    const output = execFileSync(
      process.execPath,
      ["--import", "tsx", fileURLToPath(new URL("./renderThemeProvider.ts", import.meta.url))],
      { encoding: "utf8", env: { ...process.env, NODE_OPTIONS: "" } },
    );
    const pages = JSON.parse(output) as { app: string; marketing: string; form: string };

    // The script in <head> and next-themes' own must agree
    const scripts = {
      head: (page: keyof typeof pages) =>
        [getThemeScript(), { app: "/workflows/abc", marketing: "/", form: "/forms/x" }[page]] as const,
      provider: (page: keyof typeof pages) => [scriptIn(pages[page]), ""] as const,
    };
    for (const [name, get] of Object.entries(scripts)) {
      const first = (page: keyof typeof pages, stored: string | null, systemDark: boolean) =>
        firstClass(get(page)[0], stored, systemDark, get(page)[1]);
      assert.equal(first("app", "dark", false), "dark", name);
      assert.equal(first("app", "light", true), "light", name);
      // System, also when nothing was chosen yet
      for (const stored of ["system", null]) {
        assert.equal(first("app", stored, true), "dark", name);
        assert.equal(first("app", stored, false), "light", name);
      }
      // Public pages never get a theme
      for (const page of ["marketing", "form"] as const) assert.equal(first(page, "dark", true), "public", name);
    }
    // It has to come before the page's content
    assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: getThemeScript\(\) \}\}/);

    assert.equal(readThemeChoice("dark"), "dark");
    assert.equal(readThemeChoice("light"), "light");
    for (const other of [null, undefined, "", "blue", "public"]) assert.equal(readThemeChoice(other), "system");
  });

  await test("theme: every signed-in page has it, no public page does", () => {
    for (const path of ["/workflows", "/workflows/abc", "/settings/profile", "/billing", "/upgrade", "/managed-server/thanks"]) {
      assert.equal(isThemedPath(path), true, path);
    }
    for (const path of ["/", "/pricing", "/docs", "/login", "/two-factor", "/forms/x", "/chat/x", "/workflowsx", "", null]) {
      assert.equal(isThemedPath(path), false, String(path));
    }
    // The pages there are, so a new one is not forgotten
    const walk = (folder: string, url: string) => {
      for (const name of readdirSync(folder)) {
        const at = `${folder}/${name}`;
        if (statSync(at).isDirectory()) walk(at, name.startsWith("(") ? url : `${url}/${name}`);
        else if (name === "page.tsx") assert.equal(isThemedPath(url), true, `add ${url} to THEMED_PATHS`);
      }
    };
    walk("src/app/(dashboard)", "");
  });

  await test("theme: text meets WCAG AA in light and dark", () => {
    const css = readFileSync("src/app/globals.css", "utf8").replace(/\r\n/g, "\n");
    const root = tokensOf(css, ":root");
    for (const theme of ["light", "dark"] as const) {
      const token = { ...root, ...tokensOf(css, theme === "light" ? "html.light" : ".dark") };
      const check = (label: string, text: Rgb, behind: Rgb, least = 4.5) => {
        const ratio = contrast(text, behind);
        assert.ok(ratio >= least, `${theme}: ${label} is ${ratio.toFixed(2)}:1`);
      };
      const surfaces = ["background", "card", "popover", "muted", "secondary"];
      const texts = ["foreground", "muted-foreground", "primary", "destructive", "success", "warning", "info", "pinned"];
      for (const text of texts) {
        for (const surface of surfaces) check(`${text} on ${surface}`, token[text], token[surface]);
      }
      for (const name of ["card", "popover", "primary", "secondary", "accent"]) {
        check(`${name}-foreground on ${name}`, token[`${name}-foreground`], token[name]);
      }
      check("muted-foreground on accent", token["muted-foreground"], token.accent);
      check("port label on the canvas", token.port, token.background);
      // Coloured text on its own tint (badges, error boxes), on a card
      for (const name of ["primary", "destructive", "success", "warning", "info"]) {
        check(`${name} on its tint`, token[name], over(token[name], token.card, 0.1));
      }
      // The destructive button is see-through in dark (ui/button.tsx)
      const solid = theme === "dark" ? over(token.destructive, token.card, 0.6) : token.destructive;
      check("destructive button", token["destructive-foreground"], solid);
      check("pin badge", token.background, token.pinned);
      for (const note of ["yellow", "blue", "green", "pink"]) {
        check(`${note} note`, token["note-foreground"], token[`note-${note}`]);
      }
    }
  });
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  themeChecks(async (name, fn) => {
    await fn();
    console.log(`  ok  ${name}`);
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
