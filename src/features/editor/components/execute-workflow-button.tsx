import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import { useExecuteWorkflow } from "@/features/workflows/hooks/use-workflows";

import {
    FlaskConicalIcon,
    LoaderCircle,
} from "lucide-react";

import { NodeType } from "@prisma/client";

import { useExecutionStore } from "@/features/executions/store/execution-store";
import { useSaveCanvas } from "../hooks/use-unsaved-changes";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";

// Triggers the Execute button knows how to start
export type ExecuteTrigger = Extract<
    NodeType,
    | "MANUAL_TRIGGER"
    | "SCHEDULE_TRIGGER"
    | "WEBHOOK_TRIGGER"
    | "STRIPE_TRIGGER"
    | "GOOGLE_FORM_TRIGGER"
    | "TELEGRAM_TRIGGER"
    | "WHATSAPP_TRIGGER"
    | "MESSENGER_TRIGGER"
    | "INSTAGRAM_TRIGGER"
    | "GMAIL_TRIGGER"
    | "TYPEFORM_TRIGGER"
    | "SHOPIFY_TRIGGER"
    | "WOOCOMMERCE_TRIGGER"
    | "RSS_FEED_TRIGGER"
    | "FORM_TRIGGER"
    | "MCP_SERVER_TRIGGER"
    | "EXECUTE_WORKFLOW_TRIGGER"
    | "ERROR_TRIGGER"
    | "CHAT_TRIGGER"
>;

export const ExecuteWorkflowButton = ({
    workflowId,
    trigger,
    onOpenChat,
}: {
    workflowId: string;
    // The trigger on the canvas this button runs; null when there is none
    trigger: ExecuteTrigger | null;
    onOpenChat: () => void;
}) => {

    const executeWorkflow =
        useExecuteWorkflow();

    const { handleError, modal } = useUpgradeModal();
    const { save, isSaving } = useSaveCanvas(workflowId);

    const {
        resetExecution,
        setExecutionActive,
        setExecutionId,
    } =
        useExecutionStore();

    const handleExecute =
        async () => {

            if (!trigger) return;

            // A chat workflow needs a message: open the chat instead
            if (trigger === NodeType.CHAT_TRIGGER) {
                onOpenChat();
                return;
            }

            // A run uses the saved workflow: what is on the canvas is saved first
            if (!(await save({ onlyIfChanged: true }))) return;

            // Reset previous execution state
            resetExecution();

            // Start execution mode
            setExecutionActive(true);

            executeWorkflow.mutate(
                {
                    id: workflowId,

                    // Non-manual triggers run once with a sample payload
                    trigger,
                },

                {
                    onSuccess: (
                        data
                    ) => {

                        // Save active execution ID
                        // IMPORTANT:
                        // backend must return executionId
                        if (
                            data.executionId
                        ) {
                            setExecutionId(
                                data.executionId
                            );
                        }
                    },

                    onError: (error) => {

                        // Stop execution mode
                        setExecutionActive(
                            false
                        );

                        // Plan and limit errors offer the upgrade
                        handleError(error);
                    },
                }
            );
        };

    const button = (
        <Button
            size="lg"
            onClick={handleExecute}
            disabled={
                !trigger ||
                executeWorkflow.isPending ||
                isSaving
            }
        >
            {executeWorkflow.isPending || isSaving ? (
                <LoaderCircle className="size-4 animate-spin" />
            ) : (
                <FlaskConicalIcon className="size-4" />
            )}

            Execute workflow
        </Button>
    );

    return (
        <>
            {modal}

            {trigger ? (
                button
            ) : (
                <Tooltip>
                    <TooltipTrigger asChild>
                        {/* The span keeps the tooltip working while the button is disabled */}
                        <span>{button}</span>
                    </TooltipTrigger>
                    <TooltipContent>
                        Add a trigger to run this workflow
                    </TooltipContent>
                </Tooltip>
            )}
        </>
    );
};
