"use client";

import {
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleDashed,
    Copy,
    ListTree,
    LoaderCircle,
    Pin,
    Trash2,
    XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface ExecutionLog {
    id: string;
    // Friendly node label, e.g. "HTTP Request"
    nodeName: string;
    // The node's variable name, shown as secondary text
    detail?: string;
    status: "waiting" | "loading" | "success" | "error";
    createdAt?: string;
    duration?: string;
    error?: string;
    // Pretty-printed JSON
    output?: string;
    // The node was not run: its pinned data, or the data of an earlier run
    // (a partial run), was used
    dataSource?: "pinned" | "saved";
    // Pins this output; absent when there is nothing to pin
    onPin?: () => void;
}

const DATA_SOURCE_LABELS = {
    pinned: "Not run: pinned data",
    saved: "Not run: data of its last run",
} as const;

interface ExecutionSidebarProps {
    logs: ExecutionLog[];
    // Empties the panel and the canvas status badges; nothing is deleted
    onClear?: () => void;
}

const STATUS_STYLES = {
    waiting: { icon: CircleDashed, border: "border-l-muted-foreground/40", text: "text-muted-foreground", label: "Waiting" },
    loading: { icon: LoaderCircle, border: "border-l-info", text: "text-info", label: "Running" },
    success: { icon: CheckCircle2, border: "border-l-success", text: "text-success", label: "Success" },
    error: { icon: XCircle, border: "border-l-destructive", text: "text-destructive", label: "Error" },
} as const;

// Above this size the output is shown without colours to keep the panel fast
const MAX_HIGHLIGHT_CHARS = 60_000;

// One match per JSON token: a string (optionally followed by ":" when it is
// a key), a literal, or a number
const JSON_TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

const highlightJson = (json: string): ReactNode[] => {
    const parts: ReactNode[] = [];
    let last = 0;

    for (const match of json.matchAll(JSON_TOKEN)) {
        const index = match.index ?? 0;
        if (index > last) parts.push(json.slice(last, index));

        const [text, string, colon, boolean, nil] = match;

        const className = string
            ? colon
                ? "text-info"
                : "text-success"
            : boolean
                ? "text-pinned"
                : nil
                    ? "text-muted-foreground italic"
                    : "text-warning";

        parts.push(
            string && colon ? (
                <span key={index}>
                    <span className={className}>{string}</span>
                    {colon}
                </span>
            ) : (
                <span key={index} className={className}>{text}</span>
            )
        );

        last = index + text.length;
    }

    if (last < json.length) parts.push(json.slice(last));

    return parts;
};

const CopyButton = ({ text, className }: { text: string; className?: string }) => {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;

        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {
            toast.error("Could not copy to the clipboard");
        }
    };

    return (
        <button
            type="button"
            onClick={handleCopy}
            className={cn(
                "flex items-center gap-1 rounded border bg-background/90 px-1.5 py-1 text-[10px] font-medium text-muted-foreground shadow-xs transition-colors hover:text-foreground",
                className
            )}
            aria-label="Copy"
        >
            {copied ? (
                <>
                    <Check className="size-3 text-success" />
                    Copied
                </>
            ) : (
                <Copy className="size-3" />
            )}
        </button>
    );
};

const OutputViewer = ({ output }: { output: string }) => {
    const [open, setOpen] = useState(false);

    // Only build the coloured tokens once the block is opened
    const content = useMemo(
        () =>
            !open
                ? null
                : output.length > MAX_HIGHLIGHT_CHARS
                    ? output
                    : highlightJson(output),
        [open, output]
    );

    return (
        <div className="mt-2">
            <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
                {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                View Output
            </button>

            {open && (
                <div className="relative mt-1.5 overflow-hidden rounded-md border bg-muted/40">
                    <CopyButton text={output} className="absolute right-1.5 top-1.5 z-10" />
                    <pre className="max-h-80 overflow-auto p-3 pr-12 font-mono text-[11px] leading-relaxed text-foreground/80">
                        <code>{content}</code>
                    </pre>
                </div>
            )}
        </div>
    );
};

export const ExecutionSidebar = ({ logs, onClear }: ExecutionSidebarProps) => {
    // Until the user opens or closes it: open, but closed on a phone, where it
    // would cover the canvas. The width is CSS then (below), so the canvas
    // has its real size when it first fits the workflow.
    const [choice, setChoice] = useState<boolean | null>(null);
    const isMobile = useIsMobile();
    const isOpen = choice ?? !isMobile;
    const containerRef = useRef<HTMLDivElement>(null);

    // Safely scroll only this specific container
    useEffect(() => {
        if (containerRef.current) {
            containerRef.current.scrollTo({
                top: containerRef.current.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [logs.length]);

    return (
        <div
            className={cn(
                "relative h-full min-h-0 shrink-0 bg-background flex flex-col transition-all duration-300 ease-in-out",
                choice === null
                    ? "w-0 md:w-[380px] md:border-l"
                    : isOpen
                        ? "w-[min(380px,calc(100vw-2.5rem))] border-l"
                        : "w-0 border-l-0"
            )}
        >
            {/* Premium, High-Visibility Interaction Tab */}
            <button
                onClick={() => setChoice(!isOpen)}
                className={cn(
                    "absolute top-1/2 -translate-y-1/2 z-50 flex h-14 w-5 items-center justify-center shadow-md transition-all duration-200 ease-in-out group",
                    isOpen
                        ? "-left-5 rounded-l-md border border-r-0 bg-card text-primary hover:bg-accent"
                        : "right-0 rounded-l-md bg-primary text-primary-foreground hover:bg-primary/90 hover:w-6"
                )}
                title={isOpen ? "Collapse Logs" : "Expand Logs"}
            >
                {isOpen ? (
                    <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                ) : (
                    <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
                )}
            </button>

            {/* Inner Content Wrapper (Prevents text distortion during animation) */}
            <div className="flex h-full min-h-0 w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden">
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-sm font-semibold">Execution Logs</h2>
                            {logs.length > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="border-primary/30 bg-primary/10 px-1.5 py-0 text-[10px] font-medium text-primary"
                                >
                                    {logs.length} {logs.length === 1 ? "node" : "nodes"}
                                </Badge>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">Latest run of this workflow</p>
                    </div>
                    {onClear && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                {/* The span keeps the tooltip working while the button is disabled */}
                                <span>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="size-8 text-muted-foreground hover:text-foreground"
                                        onClick={onClear}
                                        disabled={logs.length === 0}
                                        aria-label="Clear logs"
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </span>
                            </TooltipTrigger>
                            <TooltipContent>Clear logs</TooltipContent>
                        </Tooltip>
                    )}
                </div>

                {/* Logs Container: the only part of the editor that scrolls */}
                <div
                    ref={containerRef}
                    className="min-h-0 flex-1 overflow-y-auto p-3"
                    style={{ scrollbarWidth: "thin" }}
                >
                    {logs.length === 0 && (
                        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                            <div className="flex size-9 items-center justify-center rounded-full bg-muted">
                                <ListTree className="size-4 text-muted-foreground" />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                No runs yet. Execute the workflow to see logs here.
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-2">
                        {logs.map((log) => {
                            const style = STATUS_STYLES[log.status];
                            const Icon = style.icon;

                            return (
                                <div
                                    key={log.id}
                                    className={cn(
                                        "rounded-md border border-l-[3px] bg-card px-3 py-2.5",
                                        style.border
                                    )}
                                >
                                    <div className="flex items-start gap-2.5">
                                        <Icon
                                            className={cn(
                                                "mt-0.5 size-4 shrink-0",
                                                style.text,
                                                log.status === "loading" && "animate-spin"
                                            )}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-baseline justify-between gap-2">
                                                <p className="truncate text-sm font-medium">
                                                    {log.nodeName}
                                                </p>
                                                {log.duration && (
                                                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                                                        {log.duration}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="truncate text-xs text-muted-foreground">
                                                <span className={style.text}>{style.label}</span>
                                                {log.detail && (
                                                    <>
                                                        {" · "}
                                                        <span className="font-mono">{log.detail}</span>
                                                    </>
                                                )}
                                            </p>
                                            {log.dataSource && (
                                                <p className="text-xs text-pinned">
                                                    {DATA_SOURCE_LABELS[log.dataSource]}
                                                </p>
                                            )}
                                            {log.onPin && (
                                                <button
                                                    type="button"
                                                    onClick={log.onPin}
                                                    title="In runs from the editor this node is then not run again: this output is used"
                                                    className="mt-1 flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                                                >
                                                    <Pin className="size-3" />
                                                    Pin this output
                                                </button>
                                            )}

                                            {log.error && (
                                                <div className="relative mt-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 pr-10 text-xs leading-relaxed text-destructive">
                                                    <CopyButton text={log.error} className="absolute right-1.5 top-1.5" />
                                                    <p className="max-h-40 overflow-auto whitespace-pre-wrap break-words">
                                                        {log.error}
                                                    </p>
                                                </div>
                                            )}

                                            {log.output && <OutputViewer output={log.output} />}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};
