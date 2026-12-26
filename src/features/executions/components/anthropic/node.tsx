"use client"

import { Node, NodeProps, useReactFlow } from "@xyflow/react"
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node"
import { memo, useState } from "react";
import { useNodeStatus } from "../../hooks/use-node-status";
import { useConnectedModel } from "../../hooks/use-connected-model";
import { getModelName } from "../../lib/model-connection";
import { AnthropicDialog, AnthropicFormValues } from "./dialog";

type AnthropicNodeData = {
    variableName?: string;
    systemPrompt?: string;
    credentialId?: string;
    model?: string;
    userPrompt?: string;
}

type AnthropicNodeType = Node<AnthropicNodeData>

export const AnthropicNode = memo((props: NodeProps<AnthropicNodeType>) => {

    const [dialogOpen, setDialogOpen] = useState(false);
    const { setNodes } = useReactFlow()

   const nodeStatus = useNodeStatus(props.id);

    const handleOpenSettings = () => setDialogOpen(true)

    const handleSubmit = (values: AnthropicFormValues) => {
        setNodes((nodes) => nodes.map((node) => {
            if (node.id === props.id) {
                return {
                    ...node,
                    data: {
                        ...node.data,
                        ...values,
                    }
                }
            }
            return node;
        }))
    }

    const nodeData = props.data;
    // Without a credential it cannot run, whatever else is filled in
    const connected = useConnectedModel(props.id, props.type);
    const stepDescription = nodeData?.userPrompt && nodeData?.credentialId ? `claude-sonnet-5-5: ${nodeData.userPrompt.slice(0, 50)}...` : "Not Configured";
    // As another node's model it needs no prompt of its own
    const description = connected && nodeData?.credentialId ? getModelName(props.type, nodeData) : stepDescription;



    return (
        <>
            <AnthropicDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSubmit={handleSubmit}
                defaultValues={nodeData}
                connected={connected}
            />
            <BaseExecutionNode
                {...props}
                id={props.id}
                icon="/logos/anthropic.svg"
                name="Anthropic"
                status={nodeStatus.status}
                description={description}
                onSettings={handleOpenSettings}
                onDoubleClick={() => { handleOpenSettings }}
            />
        </>
    )
})

AnthropicNode.displayName = "AnthropicNode"
