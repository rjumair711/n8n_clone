"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useUpdateWorkflowName } from "../hooks/use-workflows"
import { MAX_WORKFLOW_NAME } from "../lib/workflow-name"

/** Rename, from a workflow's row menu and from the editor's settings menu. */
export const WorkflowRenameDialog = ({
    workflowId, name, open, onOpenChange,
}: {
    workflowId: string
    name: string
    open: boolean
    onOpenChange: (open: boolean) => void
}) => {
    const [value, setValue] = useState(name)
    const updateName = useUpdateWorkflowName()

    useEffect(() => { if (open) setValue(name) }, [open, name])

    const newName = value.trim()

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent onClick={(event) => event.stopPropagation()}>
                <DialogHeader>
                    <DialogTitle>Rename workflow</DialogTitle>
                    <DialogDescription>
                        Only the name changes. Its nodes, webhook addresses and past runs stay the same.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (!newName || updateName.isPending) return
                        if (newName === name) {
                            onOpenChange(false)
                            return
                        }
                        updateName.mutate({ id: workflowId, name: newName }, { onSuccess: () => onOpenChange(false) })
                    }}
                >
                    <div className="space-y-2">
                        <Label htmlFor="workflow-name">Name</Label>
                        <Input
                            id="workflow-name"
                            value={value}
                            maxLength={MAX_WORKFLOW_NAME}
                            autoFocus
                            autoComplete="off"
                            onFocus={(event) => event.target.select()}
                            onChange={(event) => setValue(event.target.value)}
                        />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={!newName || updateName.isPending}>Save</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
