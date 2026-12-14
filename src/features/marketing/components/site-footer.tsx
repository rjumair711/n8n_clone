import Link from "next/link";
import { SELF_HOSTED } from "@/config/self-hosted";
import { cn } from "@/lib/utils";
import { DIRECTORY_BADGES } from "../lib/featured-on";
import { RxjLogo } from "./rxj-logo";
import { CookieSettingsButton } from "@/features/analytics/components/cookie-settings-button";

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6";

// Only pages that exist are linked. There are no social accounts, so the
// footer has none.
const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#use-cases", label: "Use cases" },
      { href: "/#templates", label: "Templates" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/docs", label: "Docs" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#security", label: "Security" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/signup", label: "Start for free" },
    ],
  },
];

// launched.tools' own badge, which it gives as HTML. Its checker reads the
// page's source, so keep the words and the look as they are.
const LaunchedToolsBadge = () => (
  <span
    className="flex h-full items-center gap-2 rounded-[10px] border px-3"
    style={{ background: "#15170F", borderColor: "#D4D7C9" }}
  >
    <span
      className="flex size-[22px] items-center justify-center rounded-md"
      style={{ background: "#C6F94E" }}
    >
      <svg width="13" height="13" viewBox="128 120 264 264" aria-hidden="true">
        <path d="M214 120 L392 120 L392 298 Z" fill="#15170F" />
        <path
          d="M156 356 L322 190"
          stroke="#15170F"
          strokeWidth="78"
          fill="none"
        />
      </svg>
    </span>
    <span className="flex flex-col font-sans leading-tight">
      <span className="text-xs font-bold" style={{ color: "#F5F6F0" }}>
        Featured on launched.tools
      </span>
      <span className="text-[10px]" style={{ color: "#878C79" }}>
        REVIEWED ✓
      </span>
    </span>
  </span>
);

// Not on a self-hosted server: these are RXJ's listings, not its owner's
const FeaturedOn = () =>
  SELF_HOSTED ? null : (
    <section
      aria-labelledby="featured-on-title"
      className={cn(CONTAINER, "mt-12 border-t border-m-line pt-8")}
    >
      <h2
        id="featured-on-title"
        className="text-sm font-medium text-m-fg"
      >
        Featured on
      </h2>
      <ul className="mt-4 flex flex-wrap items-center gap-3">
        {DIRECTORY_BADGES.map((badge) => (
          <li key={badge.name}>
            <a
              href={badge.href}
              target="_blank"
              rel="noopener"
              className="flex h-10 items-center rounded-md text-sm text-m-muted transition-opacity hover:opacity-80"
            >
              {badge.image ? (
                // biome-ignore lint/performance/noImgElement: the directories check for their own badge address
                <img
                  src={badge.image.src}
                  alt={`Featured on ${badge.name}`}
                  width={badge.image.width}
                  height={badge.image.height}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-10 w-auto"
                />
              ) : badge.markup === "launched-tools" ? (
                <LaunchedToolsBadge />
              ) : (
                <span className="flex h-full items-center rounded-md border border-m-line px-4">
                  {badge.name}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );

export const SiteFooter = () => (
  <footer className="mkt-ink border-t border-m-line py-14">
    <div
      className={cn(
        CONTAINER,
        "grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]",
      )}
    >
      <div className="sm:col-span-2 lg:col-span-1">
        <Link href="/" aria-label="RXJ home" className="inline-flex">
          <RxjLogo height={28} />
        </Link>
        <p className="mt-4 max-w-xs text-sm leading-relaxed text-m-muted">
          AI agents and workflow automation that stay affordable.
        </p>
      </div>

      {COLUMNS.map((column) => (
        <nav key={column.title} aria-label={column.title}>
          <h2 className="text-sm font-medium text-m-fg">{column.title}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {column.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-m-muted transition-colors hover:text-m-fg"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>

    <FeaturedOn />

    <div
      className={cn(
        CONTAINER,
        "mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-m-line pt-6 text-sm text-m-muted",
      )}
    >
      <p>© {new Date().getFullYear()} RXJ. All rights reserved.</p>
      {/* Reopens the analytics banner; not shown when analytics is off */}
      <CookieSettingsButton className="transition-colors hover:text-m-fg" />
    </div>
  </footer>
);
