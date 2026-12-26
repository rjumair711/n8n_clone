import { AlertTriangleIcon, Loader2Icon, MoreVerticalIcon, PackageOpenIcon, PlusIcon, SearchIcon, TrashIcon } from "lucide-react";
import { Button } from "./ui/button";
import Link from "next/link";
import { Input } from "./ui/input";
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle
} from "./ui/empty"
import React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardTitle } from "./ui/card";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "./ui/alert-dialog";
import { DropdownMenu } from "./ui/dropdown-menu";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";






type EntityHeaderProps = {
    title: string,
    description?: string,
    newButtonLabel?: string,
    disabled?: boolean;
    isCreating?: boolean
    // More buttons, shown before the "new" button
    actions?: React.ReactNode
} & (
        | { onNew: () => void; newButtonHref?: never }
        | { newButtonHref: string; onNew?: never }
        | { onNew?: never; newButtonHref?: never }

    )




export const EntityHeader = ({
    title,
    description,
    onNew,
    newButtonHref,
    newButtonLabel,
    disabled,
    isCreating,
    actions
}: EntityHeaderProps) => {
    return (
        <div className="flex flex-row items-center justify-between gap-x-4">
            <div className="flex flex-col">
                <h1 className="text-lg md:text-xl font-semibold">{title}</h1>
                {description && (
                    <p className="text-sm md:text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            <div className="flex flex-row items-center gap-x-2">
            {actions}
            {onNew && !newButtonHref && (
                <Button disabled={isCreating || disabled}
                    size="sm"
                    onClick={onNew}
                >
                    <PlusIcon className="size-4" />
                    {newButtonLabel}
                </Button>
            )}
            {newButtonHref && !onNew && (
                <Button
                    size="sm"
                    asChild
                >
                    <Link href={newButtonHref} prefetch>
                        <PlusIcon className="size-4" />
                        {newButtonLabel}
                    </Link>
                </Button>
            )}
            </div>
        </div>
    )
}


type EntityContainerProps = {
    children: React.ReactNode,
    header?: React.ReactNode,
    search?: React.ReactNode,
    pagination?: React.ReactNode;
}

export const EntityContainer = ({
    children,
    header,
    search,
    pagination
}: EntityContainerProps) => {
    return (

        <div className="p-4 md:px-10 md:py-6 h-full">
            <div className="mx-auto max-w-7xl h-full gap-y-8 w-full flex flex-col">
                {header}
                <div className="flex flex-col gap-y-4 h-full">
                    {search}
                    {children}
                    {pagination}
                </div>
            </div>
        </div>
    )
}

interface EntitySearchProps {
    value: string,
    onChange: (value: string) => void,
    placeholder?: string
}

export const EntitySearch = ({
    value,
    onChange,
    placeholder = "Search"
}: EntitySearchProps) => {
    return (
        <div className="relative ml-auto">
            <SearchIcon className="size-3.5 absolute left-3 -translate-y-1/2 text-muted-foreground top-1/2" />
            <Input className="max-w-[200px] bg-background shadow-none border-border pl-8"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    )
}


interface EntityPaginationProps {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    disabled?: boolean
}


export const EntityPagination = ({
    page,
    totalPages,
    onPageChange,
    disabled
}: EntityPaginationProps) => {
    return (

        <div className="flex items-center w-full justify-between gap-x-2">
            <div className="flex-1 text-sm text-muted-foreground">
                Page {page} of {totalPages || 1}
            </div>
            <div className="flex items-center justify-end space-x-2 py-4">
                <Button
                    disabled={page === 1 || disabled}
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(Math.max(1, page - 1))}
                >
                    Previous
                </Button>
                <Button
                    disabled={page === totalPages || totalPages === 0 || disabled}
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                >
                    Next
                </Button>
            </div>
        </div>
    )
}


interface StateViewProps {
    message?: string;
}


export const LoadingView = ({
    message,
}: StateViewProps) => {
    return (
        <div className="flex justify-center gap-y-4 items-center h-full flex-1 flex-col">
            <Loader2Icon className="size-6 animate-spin text-primary" />
            {!!message && (
                <p className="text-sm text-muted-foreground">
                    {message}
                </p>
            )}
        </div>
    )
}




export const ErrorView = ({
    message,
}: StateViewProps) => {
    return (
        <div className="flex justify-center gap-y-4 items-center h-full flex-1 flex-col">
            <AlertTriangleIcon className="size-6 animate-spin text-primary" />
            {!!message && (
                <p className="text-sm text-muted-foreground">
                    {message}
                </p>
            )}
        </div>
    )
}

interface EmptyViewProps extends StateViewProps {
    onNew?: () => void
}

export const EmptyView = ({
    message,
    onNew
}: EmptyViewProps) => {
    return (
        <Empty className="border border-dashed bg-background">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <PackageOpenIcon />
                </EmptyMedia>
            </EmptyHeader>
            <EmptyTitle>
                No items
            </EmptyTitle>
            {!!message && (
                <EmptyDescription>
                    {message}
                </EmptyDescription>
            )}
            {!!onNew && (
                <EmptyContent>
                    <Button onClick={onNew}>
                        Add item
                    </Button>
                </EmptyContent>
            )}
        </Empty>
    )
}


interface EntityListProps<T> {
    items: T[];
    renderItem: (item: T, index: number) => React.ReactNode;
    getKey?: (item: T, index: number) => string | number;
    emptyView?: React.ReactNode;
    className?: string
}


export function EntityList<T>({
    items,
    renderItem,
    getKey,
    emptyView,
    className
}: EntityListProps<T>) {
    if (items.length === 0 && emptyView) {
        return (
            <div className="flex-1 flex justify-center">
                <div className="max-w-sm mx-auto">
                    {emptyView}
                </div>
            </div>
        )
    }


    return (
        <div className={cn(
            "flex flex-col gap-y-4",
            className,
        )}>
            {items.map((item, index) => (
                <div key={getKey ? getKey(item, index) : index}>
                    {renderItem(item, index)}
                </div>
            ))}
        </div>
    )
}



interface EntityItemProps {
    href: string;
    title: string;
    subtitle?: React.ReactNode;
    image?: React.ReactNode;
    actions?: React.ReactNode;
    // More entries for the row's menu, above Delete
    menuItems?: React.ReactNode;
    onRemove?: () => void | Promise<void>;
    isRemoving?: boolean;
    // What else is lost, shown when asking before deleting
    removeWarning?: string;
    className?: string
}


export const EntityItem = ({
    href,
    title,
    subtitle,
    image,
    actions,
    menuItems,
    onRemove,
    removeWarning,
    isRemoving,
    className
}: EntityItemProps) => {


    const [confirming, setConfirming] = React.useState(false)

    return (
        <>
        {/* Default prefetch: only the page's shell. A full prefetch here fetched
            every row's page, data included, as soon as the list was on screen */}
        <Link href={href}>
            <Card className={cn(
                "p-4 shadow-none hover:shadow cursor-pointer",
                isRemoving && "opacity-50 cursor-not-allowed",
                className,
            )}
            >
                <CardContent className="flex flex-row items-center justify-between p-0">
                    <div className="flex items-center gap-3">
                        {image}
                        <div>
                            <CardTitle className="text-base font-medium">
                                {title}
                            </CardTitle>
                            {!!subtitle && (
                                <CardDescription className="text-xs">
                                    {subtitle}
                                </CardDescription>
                            )}
                        </div>
                    </div>
                    {(actions || onRemove) && (
                        <div className="flex gap-x-4 items-center">
                            {actions}
                            {onRemove && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            aria-label={`Actions for ${title}`}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <MoreVerticalIcon className="size-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align="end"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {menuItems}
                                        <DropdownMenuItem
                                            disabled={isRemoving}
                                            onSelect={() => setConfirming(true)}
                                        >
                                            <TrashIcon className="size-4" />
                                            Delete
                                        </DropdownMenuItem>

                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </Link>
        {/* Outside the link, so its buttons do not open the row */}
        {onRemove && (
            <AlertDialog open={confirming} onOpenChange={setConfirming}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete &quot;{title}&quot;?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {removeWarning ?? "This cannot be undone."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => onRemove()}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        )}
        </>
    )
}
