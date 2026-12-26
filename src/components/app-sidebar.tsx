"use client"

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
    BookMarkedIcon,
    BookOpenIcon,
    BotIcon,
    ChevronsUpDownIcon,
    Code2Icon,
    CreditCardIcon,
    FolderOpenIcon,
    GaugeIcon,
    HistoryIcon,
    KeyIcon,
    LayoutTemplateIcon,
    LifeBuoyIcon,
    LogOutIcon,
    SettingsIcon,
    ShieldCheckIcon,
    SparklesIcon,
    UserCheckIcon,
    type LucideIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "./ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import { THEME_OPTIONS } from "./theme/theme-options"
import { readThemeChoice } from "@/config/theme"
import { authClient } from "@/lib/auth-client"
import { getInitials } from "@/lib/initials"
import { RxjLogo } from "@/features/marketing/components/rxj-logo"
import { WorkspaceSwitcher } from "@/features/workspaces/components/workspace-switcher"
import { SELF_HOSTED } from "@/config/self-hosted"
import { useTRPC } from "@/trpc/client"
import { UPGRADE_PATH } from "@/lib/subscription/access"

type NavItem = { title: string; icon: LucideIcon; url: string }

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
    {
        title: "Build",
        items: [
            { title: "Workflows", icon: FolderOpenIcon, url: "/workflows" },
            { title: "Templates", icon: LayoutTemplateIcon, url: "/templates" },
            { title: "Chatbots", icon: BotIcon, url: "/chatbots" },
        ],
    },
    {
        title: "Operate",
        items: [
            { title: "Executions", icon: HistoryIcon, url: "/executions" },
            { title: "Approvals", icon: UserCheckIcon, url: "/approvals" },
            { title: "Credentials", icon: KeyIcon, url: "/credentials" },
        ],
    },
    {
        title: "Help",
        items: [
            // The support email, a message form and My messages
            { title: "Support", icon: LifeBuoyIcon, url: "/support" },
        ],
    },
]

// Only in an admin's sidebar (the pages check it on the server too)
const ADMIN_ITEM: NavItem = { title: "Admin", icon: ShieldCheckIcon, url: "/admin" }

// The account menu, in order; Sign out comes after them
const ACCOUNT_ITEMS: NavItem[] = [
    { title: "Settings", icon: SettingsIcon, url: "/settings" },
    { title: "Usage", icon: GaugeIcon, url: "/settings/usage" },
    { title: "Billing", icon: CreditCardIcon, url: "/billing" },
    { title: "API Keys", icon: Code2Icon, url: "/settings/api-keys" },
    // The customer manual in Settings, and the public getting-started page
    { title: "Platform guide", icon: BookMarkedIcon, url: "/settings/guide" },
    { title: "Docs", icon: BookOpenIcon, url: "/docs" },
// A self-hosted server has no billing
].filter((item) => !SELF_HOSTED || item.url !== "/billing")

// One size for every item: 36px high, 16px icons, the same gap and padding
const ITEM_CLASS =
    "h-9 gap-3 px-3 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-[var(--sidebar-active)] data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground [&>svg]:size-4 data-[active=true]:[&>svg]:text-[var(--sidebar-icon-active)]"

// Above the account menu while the account is on its 7-day trial: how many
// days are left, and the way to upgrade. Not shown to a paying account, nor
// on a self-hosted server (it has no trial).
const UpgradeButton = () => {
    const trpc = useTRPC()
    const { setOpenMobile } = useSidebar()
    const { data } = useQuery({
        ...trpc.subscription.getAccess.queryOptions(),
        enabled: !SELF_HOSTED,
        staleTime: 5 * 60_000,
    })

    if (SELF_HOSTED || !data || data.state === "paid") return null

    const label =
        data.state === "expired"
            ? "Trial ended"
            : `Trial: ${data.daysLeft} ${data.daysLeft === 1 ? "day" : "days"} left`

    return (
        <SidebarMenuItem>
            <SidebarMenuButton
                asChild
                size="lg"
                tooltip={`Upgrade (${label})`}
                className="gap-3 bg-[var(--sidebar-cta)] px-3 text-sidebar-accent-foreground hover:bg-[var(--sidebar-cta-hover)] active:bg-[var(--sidebar-cta-hover)] [&>svg]:size-4"
            >
                <Link href={UPGRADE_PATH} onClick={() => setOpenMobile(false)}>
                    <SparklesIcon />
                    <div className="grid min-w-0 flex-1 text-left leading-tight">
                        <span className="truncate text-sm font-semibold">Upgrade</span>
                        <span className="truncate text-xs">{label}</span>
                    </div>
                </Link>
            </SidebarMenuButton>
        </SidebarMenuItem>
    )
}

const isActivePath = (pathname: string, url: string) =>
    pathname === url || pathname.startsWith(`${url}/`)

const AccountMenu = () => {
    const router = useRouter()
    const { isMobile, setOpenMobile } = useSidebar()
    const { data, isPending } = authClient.useSession()
    const user = data?.user
    const initials = getInitials(user?.name, user?.email)
    const { theme, setTheme } = useTheme()

    const signOut = () =>
        authClient.signOut({
            fetchOptions: { onSuccess: () => router.push("/login") },
        })

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                    size="lg"
                    tooltip={user?.name || user?.email || "Account"}
                    className="gap-3 px-2 hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent"
                    aria-label="Account menu"
                >
                    <Avatar className="size-8 rounded-lg">
                        {user?.image && <AvatarImage src={user.image} alt="" />}
                        <AvatarFallback className="rounded-lg bg-[var(--sidebar-active)] text-xs font-medium text-sidebar-accent-foreground">
                            {isPending ? "" : initials}
                        </AvatarFallback>
                    </Avatar>
                    <div className="grid min-w-0 flex-1 text-left leading-tight">
                        <span className="truncate text-sm font-medium">
                            {isPending ? " " : user?.name || user?.email}
                        </span>
                        <span className="truncate text-xs text-[var(--sidebar-muted)]">
                            {isPending ? " " : user?.email}
                        </span>
                    </div>
                    <ChevronsUpDownIcon className="ml-auto size-4 text-[var(--sidebar-muted)]" />
                </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                side={isMobile ? "top" : "right"}
                align="end"
                sideOffset={8}
                className="w-60"
            >
                <DropdownMenuLabel className="font-normal">
                    <p className="truncate text-sm font-medium">{user?.name || user?.email}</p>
                    <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    {ACCOUNT_ITEMS.map((item) => (
                        <DropdownMenuItem key={item.url} asChild>
                            <Link href={item.url} onClick={() => setOpenMobile(false)}>
                                <item.icon className="size-4" />
                                {item.title}
                            </Link>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs text-muted-foreground">Theme</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={readThemeChoice(theme)} onValueChange={setTheme} aria-label="Theme">
                    {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                        <DropdownMenuRadioItem
                            key={value}
                            value={value}
                            // The menu stays open, to see the theme before leaving it
                            onSelect={(event) => event.preventDefault()}
                        >
                            <Icon className="size-4 text-muted-foreground" />
                            {label}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut} variant="destructive">
                    <LogOutIcon className="size-4" />
                    Sign out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export const AppSidebar = () => {
    const pathname = usePathname()
    const queryClient = useQueryClient()
    const trpc = useTRPC()
    // The same answer Settings uses to show its admin sections
    const { data: security } = useQuery({ ...trpc.settings.getSecurity.queryOptions(), staleTime: 5 * 60_000 })
    const navGroups = security?.isAdmin
        ? NAV_GROUPS.map((group) =>
              group.title === "Help" ? { ...group, items: [...group.items, ADMIN_ITEM] } : group
          )
        : NAV_GROUPS
    const { state, setOpenMobile } = useSidebar()
    const isCollapsed = state === "collapsed"

    // Back from a checkout: the plan and usage are asked again
    useEffect(() => {
        const params = new URLSearchParams(window.location.search)

        if (params.has("redirect") || params.has("customer_session_token") || params.has("session_id")) {
            const timer = setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ["current-plan"] })
                queryClient.invalidateQueries({ queryKey: ["subscription"] })
            }, 500)

            const cleanUrl = window.location.pathname
            window.history.replaceState({}, "", cleanUrl)

            return () => clearTimeout(timer)
        }
    }, [queryClient])

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="gap-4 px-3 pb-3 pt-5 group-data-[collapsible=icon]:px-2">
                <Link
                    href="/"
                    aria-label="RXJ home"
                    className="flex h-8 items-center px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                >
                    <RxjLogo height={isCollapsed ? 11 : 20} />
                </Link>
                {!isCollapsed && <WorkspaceSwitcher />}
            </SidebarHeader>

            <SidebarContent className="gap-1">
                {navGroups.map((group) => (
                    <SidebarGroup key={group.title} className="px-3 py-3 group-data-[collapsible=icon]:px-2">
                        <SidebarGroupLabel className="mb-1 h-7 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)]">
                            {group.title}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu className="gap-1">
                                {group.items.map((item) => (
                                    <SidebarMenuItem key={item.url}>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={item.title}
                                            isActive={isActivePath(pathname, item.url)}
                                            className={ITEM_CLASS}
                                        >
                                            {/* Default prefetch: the page's shell, not its data */}
                                            <Link href={item.url} onClick={() => setOpenMobile(false)}>
                                                <item.icon />
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                ))}
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border px-3 py-4 group-data-[collapsible=icon]:px-2">
                <SidebarMenu className="gap-3">
                    <UpgradeButton />
                    <SidebarMenuItem>
                        <AccountMenu />
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    )
}
