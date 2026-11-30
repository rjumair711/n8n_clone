"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SELF_HOSTED } from "@/config/self-hosted";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";
import { searchSettings, SETTINGS_GROUPS, settingsHref } from "../lib/sections";

const isActive = (pathname: string, slug: string) => pathname === settingsHref(slug);

/**
 * The menu of Settings: grouped on the left from md up, and a row of tabs
 * that scrolls sideways on phones. Links use the default prefetch.
 */
export const SettingsNav = () => {
    const pathname = usePathname();
    const tabs = useRef<HTMLDivElement>(null);
    const trpc = useTRPC();
    // The platform's admin sections are only listed for its admins (the
    // pages say so themselves to anyone who opens them by address)
    const { data: security } = useQuery(trpc.settings.getSecurity.queryOptions());
    const isAdmin = !!security?.isAdmin;

    const [query, setQuery] = useState("");
    const allGroups = useMemo(
        () =>
            SETTINGS_GROUPS.map((group) => ({
                ...group,
                sections: group.sections.filter(
                    (section) =>
                        (isAdmin || !section.adminOnly) && (!SELF_HOSTED || !section.hostedOnly)
                ),
            })).filter((group) => group.sections.length > 0),
        [isAdmin]
    );
    const groups = useMemo(() => searchSettings(allGroups, query), [allGroups, query]);
    const sections = useMemo(() => groups.flatMap((group) => group.sections), [groups]);

    // The open tab is scrolled into view on phones
    useEffect(() => {
        const active = tabs.current?.querySelector<HTMLElement>("[data-active=true]");
        active?.scrollIntoView({ block: "nearest", inline: "center" });
    }, [pathname]);

    const search = (
        <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search settings"
            aria-label="Search settings"
            className="h-8"
        />
    );
    const nothingFound = groups.length === 0 && (
        <p className="px-3 text-sm text-muted-foreground">No settings found.</p>
    );

    return (
        <>
            <nav aria-label="Settings" className="hidden w-52 shrink-0 md:block">
                <div className="sticky top-6 space-y-5">
                    {search}
                    {nothingFound}
                    {groups.map((group) => (
                        <div key={group.title}>
                            <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
                                {group.title}
                            </p>
                            <ul className="space-y-0.5">
                                {group.sections.map((section) => {
                                    const active = isActive(pathname, section.slug);

                                    return (
                                        <li key={section.slug}>
                                            <Link
                                                href={settingsHref(section.slug)}
                                                aria-current={active ? "page" : undefined}
                                                className={cn(
                                                    "flex h-8 items-center rounded-md px-3 text-sm transition-colors",
                                                    active
                                                        ? "bg-accent font-medium text-accent-foreground"
                                                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                                                )}
                                            >
                                                {section.title}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>
            </nav>

            <div className="space-y-2 md:hidden">
                {search}
                {nothingFound}
            </div>
            <div
                ref={tabs}
                role="navigation"
                aria-label="Settings"
                className="-mx-4 flex gap-1 overflow-x-auto border-b px-4 md:hidden"
            >
                {sections.map((section) => {
                    const active = isActive(pathname, section.slug);

                    return (
                        <Link
                            key={section.slug}
                            href={settingsHref(section.slug)}
                            data-active={active}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors",
                                active
                                    ? "border-primary font-medium text-foreground"
                                    : "border-transparent text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {section.title}
                        </Link>
                    );
                })}
            </div>
        </>
    );
};
