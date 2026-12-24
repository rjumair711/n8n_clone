"use client"

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Switch } from '@/components/ui/switch'
import { useDuplicateWorkflow, useExportWorkflow, useSetSaveExecutionData, useSetWorkflowActive, useSuspenseWorkflow, useUpdateWorkflowName } from '@/features/workflows/hooks/use-workflows'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { WorkflowBudgetDialog } from '@/features/ai-usage/components/workflow-budget-dialog'
import { FlaskConicalIcon, SaveIcon, SettingsIcon, Workflow } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useEffect, useRef, useState } from 'react'
import { useHasUnsavedChanges, useSaveCanvas } from '../hooks/use-unsaved-changes'
import { VersionHistory } from '@/features/workflows/components/version-history'
import { WorkflowRenameDialog } from '@/features/workflows/components/workflow-rename-dialog'
import { MAX_WORKFLOW_NAME } from '@/features/workflows/lib/workflow-name'
import { WorkflowTimezoneDialog } from '@/features/workflows/components/workflow-timezone-dialog'
import { EditorHelpButton } from '@/features/support/components/editor-help-button'



export const EditorSaveButton = ({ workflowId }: { workflowId: string }) => {
    const unsaved = useHasUnsavedChanges()
    const { save, isSaving } = useSaveCanvas(workflowId)

    return (
        <div className="flex shrink-0 items-center gap-2">
            {unsaved && (
                <span role="status" className="hidden whitespace-nowrap text-xs text-amber-600 lg:inline">
                    Unsaved changes
                </span>
            )}
            <Button size="sm" onClick={() => save()} disabled={isSaving} className="relative" aria-label={unsaved ? "Save (unsaved changes)" : "Save"}>
                <SaveIcon className='size-4' />
                <span className="hidden sm:inline">Save</span>
                {unsaved && (
                    <span aria-hidden className="absolute -right-1 -top-1 size-2.5 rounded-full bg-amber-500 ring-2 ring-background" />
                )}
            </Button>
        </div>
    )
}

// Workflow settings. "Don't save node input/output" is for workflows that
// handle data which should not be kept: only status and errors are stored.
export const EditorSettingsMenu = ({ workflowId }: { workflowId: string }) => {
    const { data: workflow } = useSuspenseWorkflow(workflowId)
    const setSaveExecutionData = useSetSaveExecutionData()
    const exportWorkflow = useExportWorkflow()
    const duplicateWorkflow = useDuplicateWorkflow()
    const router = useRouter()
    const unsaved = useHasUnsavedChanges()
    const [budgetOpen, setBudgetOpen] = useState(false)
    const [timezoneOpen, setTimezoneOpen] = useState(false)
    const [renameOpen, setRenameOpen] = useState(false)

    return (
        <>
        <WorkflowBudgetDialog
            workflowId={workflowId}
            open={budgetOpen}
            onOpenChange={setBudgetOpen}
        />
        <WorkflowRenameDialog
            workflowId={workflowId}
            name={workflow.name}
            open={renameOpen}
            onOpenChange={setRenameOpen}
        />
        <WorkflowTimezoneDialog
            workflowId={workflowId}
            timezone={workflow.timezone ?? null}
            open={timezoneOpen}
            onOpenChange={setTimezoneOpen}
        />
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" title="Workflow settings" aria-label="Workflow settings" className='ml-auto shrink-0'>
                    <SettingsIcon className='size-4' />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className='w-80'>
                <DropdownMenuLabel>Workflow settings</DropdownMenuLabel>
                <DropdownMenuItem
                    onSelect={() => setRenameOpen(true)}
                    className='items-start pl-8'
                >
                    <div className='min-w-0 space-y-1'>
                        <div>Rename...</div>
                        <p className='truncate text-xs text-muted-foreground'>{workflow.name}</p>
                    </div>
                </DropdownMenuItem>
                <DropdownMenuCheckboxItem
                    checked={!workflow.saveExecutionData}
                    disabled={setSaveExecutionData.isPending}
                    onCheckedChange={(dontSave) =>
                        setSaveExecutionData.mutate({ id: workflowId, save: !dontSave })
                    }
                    className='items-start'
                >
                    <div className='space-y-1'>
                        <div>Don&apos;t save node input/output</div>
                        <p className='text-xs text-muted-foreground'>
                            Runs keep only their status and errors. They cannot be
                            retried, and a webhook that answers &quot;when the last node
                            finishes&quot; gets an empty answer.
                        </p>
                    </div>
                </DropdownMenuCheckboxItem>
                <DropdownMenuItem
                    onSelect={() => setTimezoneOpen(true)}
                    className='items-start pl-8'
                >
                    <div className='space-y-1'>
                        <div>Time zone: {workflow.timezone ?? 'UTC'}</div>
                        <p className='text-xs text-muted-foreground'>
                            The clock this workflow&apos;s Schedule Triggers read.
                        </p>
                    </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onSelect={() => {
                        // The copy opens in this tab, and is made of what is saved
                        if (unsaved) {
                            toast.info("Save your changes first")
                            return
                        }
                        duplicateWorkflow.mutate({ id: workflowId }, {
                            onSuccess: (copy) => router.push(`/workflows/${copy.id}`),
                            onError: (error) => toast.error(`Failed to duplicate: ${error.message}`),
                        })
                    }}
                    disabled={duplicateWorkflow.isPending}
                    className='items-start pl-8'
                >
                    <div className='space-y-1'>
                        <div>Duplicate</div>
                        <p className='text-xs text-muted-foreground'>
                            A copy of the saved workflow, inactive, with the same credentials.
                        </p>
                    </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onSelect={() => exportWorkflow.mutate({ id: workflowId })}
                    disabled={exportWorkflow.isPending}
                    className='items-start pl-8'
                >
                    <div className='space-y-1'>
                        <div>Download as JSON</div>
                        <p className='text-xs text-muted-foreground'>
                            The saved version, for a backup or another account.
                            Secrets and webhook URLs are left out.
                        </p>
                    </div>
                </DropdownMenuItem>
                {/* Its button in the header is hidden on phones */}
                <DropdownMenuItem asChild className='items-start pl-8 sm:hidden'>
                    <Link href={`/workflows/${workflowId}/evaluations`}>Evaluations</Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onSelect={() => setBudgetOpen(true)}
                    className='items-start pl-8'
                >
                    <div className='space-y-1'>
                        <div>Monthly AI budget...</div>
                        <p className='text-xs text-muted-foreground'>
                            Stops this workflow&apos;s AI nodes once its AI spend of the
                            month reaches an amount you set.
                        </p>
                    </div>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
        </>
    )
}

// Schedules and webhooks only fire while the workflow is active
export const EditorActiveToggle = ({ workflowId }: { workflowId: string }) => {
    const { data: workflow } = useSuspenseWorkflow(workflowId)
    const setActive = useSetWorkflowActive()

    return (
        <label
            className='flex items-center gap-2 text-sm cursor-pointer select-none'
            title='Active workflows run from their schedule and webhook triggers'
        >
            <span className={`hidden sm:inline ${workflow.active ? 'font-medium' : 'text-muted-foreground'}`}>
                {workflow.active ? 'Active' : 'Inactive'}
            </span>
            <Switch
                checked={workflow.active}
                aria-label="Active"
                disabled={setActive.isPending}
                onCheckedChange={(active) => setActive.mutate({ id: workflowId, active })}
            />
        </label>
    )
}

export const EditorNameInput = ({ workflowId }: { workflowId: string }) => {
    const { data: workflow } = useSuspenseWorkflow(workflowId)
    const updateWorkflow = useUpdateWorkflowName()


    const [isEditing, setIsEditing] = useState(false)
    const [name, setName] = useState(workflow.name)

    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (workflow.name) {
            setName(workflow.name)
        }
    }, [workflow.name])

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            inputRef.current.select()
        }
    }, [isEditing])


    const handleSave = async () => {
        const newName = name.trim()
        // An emptied field keeps the old name
        if (!newName || newName === workflow.name) {
            setName(workflow.name)
            setIsEditing(false)
            return
        }

        try {
            await updateWorkflow.mutateAsync({
                id: workflowId,
                name: newName,
            })
        } catch {
            setName(workflow.name)
        } finally {
            setIsEditing(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSave()
        } else if (e.key === "Escape") {
            setName(workflow.name)
            setIsEditing(false)
        }
    }

    if (isEditing) {
        return (
            <Input
                disabled={updateWorkflow.isPending}
                ref={inputRef}
                value={name}
                maxLength={MAX_WORKFLOW_NAME}
                onChange={(e) => setName(e.target.value)}
                onBlur={handleSave}
                onKeyDown={handleKeyDown}
                className="h-7 w-auto min-w-[100px] px-2"
            />
        )
    }

    return (
        <BreadcrumbItem
            onClick={() => setIsEditing(true)}
            title={workflow.name}
            className="min-w-0 transition-colors cursor-pointer hover:text-foreground">
            <span className="truncate">{workflow.name}</span>
        </BreadcrumbItem>
    )
}


export const EditorBreadcrumbs = ({ workflowId }: { workflowId: string }) => {
    return (
        <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem className="hidden md:inline-flex">
                    <BreadcrumbLink asChild>
                        <Link prefetch href="/workflows">
                            Workflows
                        </Link>
                    </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <EditorNameInput workflowId={workflowId} />
            </BreadcrumbList>
        </Breadcrumb>

    )
}

export const EditorHeader = ({ workflowId }: { workflowId: string }) => {
    return (
        <header className='flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4 bg-background'>
            <SidebarTrigger />
            <div className='flex flex-row items-center justify-between gap-x-1 sm:gap-x-2 lg:gap-x-4 min-w-0 flex-1'>
                <EditorBreadcrumbs workflowId={workflowId} />
                <EditorSettingsMenu workflowId={workflowId} />
                <EditorActiveToggle workflowId={workflowId} />
                <VersionHistory workflowId={workflowId} />
                <Button size="sm" variant="outline" asChild className="hidden sm:inline-flex" title="Evaluations: test this workflow over a dataset">
                    <Link href={`/workflows/${workflowId}/evaluations`}>
                        <FlaskConicalIcon className="size-4" />
                        <span className="hidden lg:inline">Evaluations</span>
                    </Link>
                </Button>
                <EditorHelpButton workflowId={workflowId} />
                <EditorSaveButton workflowId={workflowId} />
            </div>
        </header>
    )
}



