"use client"

import { NodeToolbar, useNodeId, useReactFlow } from "@xyflow/react"
import type { ReactNode } from "react"
import { Button } from "./ui/button";
import { BookOpenIcon, SettingsIcon, TrashIcon } from "lucide-react";
import { guideTopicForNode, guideTopicHref } from "@/features/settings/lib/guide-links";


interface WorkflowNodeProps {
    children: ReactNode,
    showToolbar?: boolean;
    onDelete?: () => void;
    onSettings?: () => void;
    // Extra toolbar buttons, shown between Settings and Delete
    extraActions?: ReactNode;
    name?: string;
    description?: string;
}

export function WorkflowNode({
    children,
showToolbar = true,
    onDelete,
    onSettings,
    extraActions,
    name,
    description
}: WorkflowNodeProps) {
    const nodeId = useNodeId();
    const { getNode } = useReactFlow();

    // The guide's topic about this node type, in a new tab so the canvas
    // (and anything not saved yet) stays as it is
    const openGuide = () => {
        const topic = guideTopicForNode(nodeId ? getNode(nodeId)?.type : undefined);
        window.open(topic ? guideTopicHref(topic) : "/settings/guide", "_blank", "noopener");
    };

    return (
        <>
            {showToolbar && (
                <NodeToolbar>
                    <Button size="sm" variant="ghost" onClick={onSettings} title="Settings" aria-label={`Settings of ${name ?? "this node"}`}>
                        <SettingsIcon className="size-4" />
                    </Button>
                    {extraActions}
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={openGuide}
                        title="How this node works (Platform guide)"
                        aria-label="How this node works (Platform guide)"
                    >
                        <BookOpenIcon className="size-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={onDelete} title="Delete (Ctrl+Z brings it back)" aria-label={`Delete ${name ?? "this node"}`}>
                        <TrashIcon className="size-4" />
                    </Button>
                </NodeToolbar>
            )}
            {children}
            {name && (
                // Part of the node, not a toolbar: it gets smaller with the
                // canvas, so zoomed out labels do not cover each other. Tidy
                // Up keeps this much room (LABEL_WIDTH in tidy-up.ts).
                <div className="pointer-events-none absolute left-1/2 top-full w-[200px] -translate-x-1/2 pt-2.5 text-center">
                    <p className="font-medium">{name}</p>
                    {description && (
                        <p className="text-muted-foreground truncate text-sm">{description}</p>
                    )}
                </div>
            )}
        </>
    )
}
