"use client";

import { memo, useMemo, useState } from "react";
import { Handle, Position, NodeProps, useReactFlow, Node, useEdges } from "@xyflow/react";
import { Bot, Settings, Trash2 } from "lucide-react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { AIAgentDialog, type AIAgentFormValues, type ConnectedTool } from "./dialog";
import { NodeErrorSettings } from "@/components/node-error-settings";
import { NodeTestActions, PinnedBadge } from "@/features/executions/components/node-test-actions";

const PORT_COLOR = "var(--port)";

type AIAgentNodeData = Partial<AIAgentFormValues> & { systemPrompt?: string };

export const AIAgentNode = memo(({ id, selected, data }: NodeProps<Node<AIAgentNodeData>>) => {
  const { setNodes, setEdges, getNode } = useReactFlow();
  const edges = useEdges();
  const [dialogOpen, setDialogOpen] = useState(false);
  const nodeStatus = useNodeStatus(id);

  // 🚀 n8n Style: Compute tool attachments dynamically from canvas edges
  const tools = useMemo<ConnectedTool[]>(
    () =>
      edges
        .filter((edge) => edge.target === id && edge.targetHandle === "sub-tools")
        .flatMap((edge) => {
          const source = getNode(edge.source);
          return source
            ? [{ id: source.id, type: source.type || "", data: source.data || {} }]
            : [];
        }),
    [edges, id, getNode]
  );
  const toolCount = tools.length;

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNodes((nodes) => nodes.filter((node) => node.id !== id));
    setEdges((edges) => edges.filter((edge) => edge.source !== id && edge.target !== id));
  };

  const handleOpenSettings = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDialogOpen(true);
  };

  const handleSubmit = (values: AIAgentFormValues) => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, ...values } }
          : node
      )
    );
  };

  const statusBorder =
    nodeStatus.status === "loading"
      ? "border-2 border-info animate-pulse"
      : nodeStatus.status === "success"
        ? "border-2 border-success"
        : nodeStatus.status === "error"
          ? "border-2 border-destructive"
          : selected
            ? "border-2 border-primary"
            : "border border-border hover:border-muted-foreground";

  const buttonVisibility = selected
    ? "opacity-100 scale-100"
    : "opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100";

  return (
    <div className="relative selection:bg-transparent group">

      <AIAgentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={data}
        tools={tools}
      />

      {/* Error handling (On Error, Retry On Fail, Execute Once) */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className={`absolute -top-3 right-[60px] z-10 bg-popover text-popover-foreground border rounded-full shadow-sm hover:bg-accent transition-all duration-200 [&_button]:h-[30px] [&_button]:w-[30px] [&_button]:rounded-full [&_button]:p-0 ${buttonVisibility}`}
      >
        <NodeErrorSettings nodeId={id} />
      </div>

      {/* Test data: pin the output, run this node only, run from here */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className={`absolute -top-3 right-[96px] z-10 bg-popover text-popover-foreground border rounded-full shadow-sm hover:bg-accent transition-all duration-200 [&_button]:h-[30px] [&_button]:w-[30px] [&_button]:rounded-full [&_button]:p-0 ${buttonVisibility}`}
      >
        <NodeTestActions nodeId={id} />
      </div>

      <div className="absolute left-2 top-2">
        <PinnedBadge nodeId={id} />
      </div>

      {/* Settings Button */}
      <button
        onClick={handleOpenSettings}
        className={`absolute -top-3 right-6 z-10 p-1.5 bg-popover text-popover-foreground border rounded-full shadow-sm hover:bg-accent transition-all duration-200 ${buttonVisibility}`}
        title="Settings"
      >
        <Settings className="w-4 h-4" strokeWidth={2} />
      </button>

      {/* Delete Button */}
      <button
        onClick={handleDelete}
        className={`absolute -top-3 -right-3 z-10 p-1.5 bg-popover text-destructive border border-destructive/30 rounded-full shadow-sm hover:bg-accent transition-all duration-200 ${buttonVisibility}`}
        title="Delete Node"
      >
        <Trash2 className="w-4 h-4" strokeWidth={2} />
      </button>

      {/* Main Node Body */}
      <div
        onDoubleClick={() => handleOpenSettings()}
        className={`w-[260px] h-[100px] bg-card rounded-xl shadow-sm transition-colors flex items-center pl-[42px] pr-6 gap-[18px] ${statusBorder}`}
      >
        <Bot className="w-9 h-9 text-card-foreground flex-shrink-0" strokeWidth={1.6} />
        <div className="flex flex-col min-w-0 text-left leading-tight">
          <span className="font-semibold text-card-foreground text-[16px] truncate">
            AI Agent
          </span>
          <span className="text-[13px] text-muted-foreground truncate">
            Tools Agent
          </span>
        </div>
      </div>

      {/* Main sequential execution handles */}
      <Handle
        type="target"
        position={Position.Left}
        id="flow-in"
        className="!w-2 !h-4 !rounded-[2px] !bg-muted-foreground !border-0"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="flow-out"
        className="!w-3 !h-3 !rounded-full !bg-muted-foreground !border-2 !border-card"
      />

      {/* Sub-connection input ports */}
      <Handle
        type="target"
        position={Position.Bottom}
        id="sub-model"
        className="!left-[14%] !w-2.5 !h-2.5 !rounded-none !rotate-45 !border !border-card"
        style={{ background: PORT_COLOR }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="sub-parser"
        className="!left-[40%] !w-2.5 !h-2.5 !rounded-none !rotate-45 !border !border-card"
        style={{ background: PORT_COLOR }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="sub-memory"
        className="!left-[63%] !w-2.5 !h-2.5 !rounded-none !rotate-45 !border !border-card"
        style={{ background: PORT_COLOR }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="sub-tools"
        className="!left-[85%] !w-2.5 !h-2.5 !rounded-none !rotate-45 !border !border-card"
        style={{ background: PORT_COLOR }}
      />

      {/* Labels */}
      <span
        className="absolute left-[14%] top-full -translate-x-1/2 mt-1.5 text-[10px] font-medium whitespace-nowrap pointer-events-none"
        style={{ color: PORT_COLOR }}
      >
        Chat Model<span className="text-destructive">*</span>
      </span>
      <span
        className="absolute left-[40%] top-full -translate-x-1/2 mt-1.5 text-[10px] font-medium whitespace-nowrap pointer-events-none"
        style={{ color: PORT_COLOR }}
      >
        Parser
      </span>
      <span
        className="absolute left-[63%] top-full -translate-x-1/2 mt-1.5 text-[10px] font-medium whitespace-nowrap pointer-events-none"
        style={{ color: PORT_COLOR }}
      >
        Memory
      </span>
      <span
        className="absolute left-[85%] top-full -translate-x-1/2 mt-1.5 text-[10px] font-medium whitespace-nowrap pointer-events-none"
        style={{ color: PORT_COLOR }}
      >
        Tools {toolCount > 0 && `(${toolCount})`}
      </span>
    </div>
  );
});

AIAgentNode.displayName = "AIAgentNode";
