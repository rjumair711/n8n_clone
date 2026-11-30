"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useHasUnsavedChanges, useSaveCanvas } from "../hooks/use-unsaved-changes";
import { leavesEditor } from "../lib/workflow-signature";

/**
 * Asks before unsaved changes are lost: the browser's own question when the
 * tab is closed or reloaded, and a dialog for links inside the app.
 */
export const LeaveGuard = ({ workflowId }: { workflowId: string }) => {
  const unsaved = useHasUnsavedChanges();
  const router = useRouter();
  const { save, isSaving } = useSaveCanvas(workflowId);
  const [destination, setDestination] = useState<string | null>(null);

  useEffect(() => {
    if (!unsaved) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const target = { href: link.href, target: link.target, download: link.hasAttribute("download") };
      if (!leavesEditor(target, window.location, event)) return;
      event.preventDefault();
      event.stopPropagation();
      setDestination(link.href.slice(window.location.origin.length));
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    // Before the link's own handler
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);

  const leave = () => {
    if (destination) router.push(destination);
    setDestination(null);
  };

  return (
    <AlertDialog open={destination !== null} onOpenChange={(open) => !open && setDestination(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>
            This workflow has changes that are not saved. They are lost when you leave.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay</AlertDialogCancel>
          <Button variant="outline" onClick={leave} disabled={isSaving}>
            Leave without saving
          </Button>
          <Button
            disabled={isSaving}
            onClick={async () => {
              if (await save()) leave();
            }}
          >
            Save and leave
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
