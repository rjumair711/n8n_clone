"use client"

import { ExecutionStatus } from "@prisma/client"
import { formatTriggerSource } from "@/config/trigger-sources";
import { BanIcon, CheckCircle2Icon, ClockIcon, HourglassIcon, Loader2Icon, RotateCcwIcon, XCircleIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { useCancelExecution, useRetryExecution, useSuspenseExecution } from "../hooks/use-executions"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { format, formatDistanceToNow } from "date-fns"
import { Input } from "@/components/ui/input"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { ExecutionAiUsage } from "@/features/ai-usage/components/execution-ai-usage"
import { PendingApprovals } from "@/features/approvals/components/pending-approvals"
import { guideTopicForError, guideTopicHref } from "@/features/settings/lib/guide-links"


const getStatusIcon = (status: ExecutionStatus) => {
    switch (status) {
        case ExecutionStatus.SUCCESS:
            return <CheckCircle2Icon className="size-5 text-success" />
        case ExecutionStatus.FAILED:
            return <XCircleIcon className="size-5 text-destructive" />
        case ExecutionStatus.RUNNING:
            return <Loader2Icon className="size-5 text-info" />
        case ExecutionStatus.WAITING:
            return <HourglassIcon className="size-5 text-warning" />
        default:
            return <ClockIcon className="size-5 text-muted-foreground" />
    }
}

const formatStatus = (status: ExecutionStatus) => {
    return status.charAt(0) + status.slice(1).toLowerCase()
}

export const ExecutionView = ({
    executionId
}: {
    executionId: string
}) => {
    const { data: execution } = useSuspenseExecution(executionId);
    const [showStackTrace, setShowStackTrace] = useState(false)
    const router = useRouter()
    const retryExecution = useRetryExecution()
    const cancelExecution = useCancelExecution()

    const isWaiting = execution.status === ExecutionStatus.WAITING
    const isUnfinished = isWaiting || execution.status === ExecutionStatus.RUNNING

    // Runs the workflow again from the same trigger with the same data
    const handleRetry = () => {
        retryExecution.mutate(
            { id: executionId },
            { onSuccess: (retried) => router.push(`/executions/${retried.id}`) }
        )
    }

    const duration = execution.completedAt
        ? Math.round(
            (new Date(execution.completedAt).getTime() - new Date(execution.startedAt).
                getTime()) / 1000,
        ) : null;

    return (
        <Card className="shadow-none">
            <CardHeader>
                <div className="flex items-center gap-3">
                    {getStatusIcon(execution.status)}
                    <div>
                        <CardTitle>
                            {formatStatus(execution.status)}
                        </CardTitle>
                        <CardDescription>
                            Execution for {execution.workflow.name}
                        </CardDescription>
                    </div>
                    {isWaiting && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="ml-auto"
                            onClick={() => cancelExecution.mutate({ id: executionId })}
                            disabled={cancelExecution.isPending}
                            title="Stops the execution: the nodes after the one it waits at will not run"
                        >
                            <BanIcon className="size-4" />
                            Cancel
                        </Button>
                    )}
                    {!isUnfinished && execution.trigger && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="ml-auto"
                            onClick={handleRetry}
                            disabled={retryExecution.isPending}
                            title="Runs the workflow again from the same trigger with the same data"
                        >
                            <RotateCcwIcon className="size-4" />
                            {execution.status === ExecutionStatus.FAILED ? "Retry" : "Run again"}
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">
                            Workflow
                        </p>
                        <Link
                            prefetch
                            className="text-sm hover:underline text-primary"
                            href={`/workflows/${execution.workflowId}`}
                        >
                            {execution.workflow.name}
                        </Link>
                    </div>

                    <div>
                        <p className="text-sm font-medium
                        text-muted-foreground">Status</p>
                        <p className="text-sm">{formatStatus(execution.status)}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium
                        text-muted-foreground">Workflow version</p>
                        <p
                            className="text-sm"
                            title="The saved version of the workflow this execution ran. See History in the editor."
                        >
                            {execution.workflowVersionNumber
                                ? `Version ${execution.workflowVersionNumber}`
                                : "Not recorded"}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm font-medium
                        text-muted-foreground">Trigger</p>
                        <p className="text-sm">{formatTriggerSource(execution.triggerSource) ?? "Unknown"}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium
                        text-muted-foreground">Started</p>
                        <p className="text-sm">{formatDistanceToNow(execution.startedAt, { addSuffix: true })}</p>
                    </div>
                    {execution.completedAt ? (
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Started</p>
                            <p className="text-sm">{formatDistanceToNow(execution.startedAt, { addSuffix: true })}</p>
                        </div>
                    ) : null}
                    {duration !== null ? (
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Duration</p>
                            <p className="text-sm">{duration}s</p>
                        </div>
                    ) : null}
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Event ID</p>
                        <p className="text-sm">{execution.inngestEventId}s</p>
                    </div>
                </div>
                {isWaiting && (
                    <div className="mt-6 p-4 rounded-md space-y-3 bg-warning/10 text-warning">
                        <p className="text-sm font-medium">
                            {execution.waitingFor === "webhook"
                                ? "Paused at a Wait node until its resume URL is called"
                                : execution.waitingFor === "approval"
                                    ? "Paused until an approval request is answered"
                                    : execution.waitingFor === "form"
                                        ? "Paused until a form is submitted"
                                        : execution.waitingFor === "form-submitted"
                                            ? "A form was submitted; the workflow is about to continue"
                                            : "Paused at a Wait node"}
                        </p>
                        {execution.waitingUntil && (
                            <p className="text-sm">
                                {execution.waitingFor === "webhook" || execution.waitingFor === "form"
                                    ? "Times out"
                                    : execution.waitingFor === "approval"
                                        ? "The request expires"
                                        : "Continues"}{" "}
                                {formatDistanceToNow(execution.waitingUntil, { addSuffix: true })}{" "}
                                ({format(execution.waitingUntil, "PPpp")})
                            </p>
                        )}
                        {execution.waitingFor === "approval" && (
                            <div className="text-foreground">
                                <PendingApprovals executionId={executionId} />
                            </div>
                        )}
                        {execution.formUrl && (
                            <div className="space-y-1">
                                <p className="text-sm">
                                    Form URL. Anyone who has it can fill in this form:
                                </p>
                                <Input
                                    value={execution.formUrl}
                                    readOnly
                                    className="font-mono text-xs bg-background text-foreground"
                                    onFocus={(event) => event.target.select()}
                                />
                            </div>
                        )}
                        {execution.resumeUrl && (
                            <div className="space-y-1">
                                <p className="text-sm">
                                    Resume URL. Anyone who has it can continue this execution:
                                </p>
                                <Input
                                    value={execution.resumeUrl}
                                    readOnly
                                    className="font-mono text-xs bg-background text-foreground"
                                    onFocus={(event) => event.target.select()}
                                />
                            </div>
                        )}
                    </div>
                )}
                {execution.error && (
                    <div className="mt-6 p-4 bg-destructive/10 rounded-md space-y-3">
                        <div>
                            <p className="text-sm mb-2 font-medium text-destructive">
                                Error
                            </p>
                            <p className="text-sm text-destructive font-mono">
                                {execution.error}
                            </p>
                            <Link
                                href={guideTopicHref(guideTopicForError(execution.error))}
                                className="mt-2 inline-block text-sm font-medium text-destructive underline underline-offset-4"
                            >
                                How to fix this (Platform guide)
                            </Link>
                        </div>
                        {execution.errorStack && (
                            <Collapsible
                                open={showStackTrace}
                                onOpenChange={setShowStackTrace}
                            >
                                <CollapsibleTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        {showStackTrace
                                            ? "Hide stack trace"
                                            : "Show stack trace"
                                        }
                                    </Button>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <pre className="text-sm font-mono text-destructive
                                    overflow-auto mt-2 p-2 rounded border border-destructive/30">
                                        {execution.errorStack}
                                    </pre>
                                </CollapsibleContent>
                            </Collapsible>
                        )}
                    </div>
                )}

                <ExecutionAiUsage
                    executionId={executionId}
                    isRunning={execution.status === ExecutionStatus.RUNNING}
                />

                {execution.dataDeletedAt && (
                    <p className="mt-6 text-sm text-muted-foreground">
                        The data of this execution was deleted after your
                        retention period. Its status and error are kept until
                        the end of the month.
                    </p>
                )}

                {execution.output && (
                    <div className="mt-6 p-4 bg-muted rounded-md">
                        <p className="text-sm font-medium mb-2">Output</p>
                        <pre className="text-xs font-mono overflow-auto">
                            {JSON.stringify(execution.output, null, 2)}
                        </pre>
                    </div>
                )}
            </CardContent>

        </Card>
    )

}