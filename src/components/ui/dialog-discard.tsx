"use client";

import { useEffect, useRef, useState } from "react";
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

// Controls that change a setting without an input event of their own. The
// lists of a select are portals, but React events still pass through here.
const SETTING_CONTROL = "[role=option],[role=switch],[role=checkbox],[role=radio],[role=menuitem],[role=menuitemcheckbox]";

const OnMount = ({ run }: { run: () => void }) => {
  const latest = useRef(run);
  useEffect(() => latest.current(), []);
  return null;
};

/**
 * For the node dialogs of the workflow editor: once something was changed,
 * Escape, the X and a click outside ask before the changes are dropped.
 * Saving closes the dialog from the outside and is not asked about.
 */
export const useDiscardGuard = (enabled: boolean) => {
  const touched = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [asking, setAsking] = useState(false);

  const reset = () => {
    touched.current = false;
    setAsking(false);
  };

  const touch = (event: React.SyntheticEvent) => {
    // Not the variable picker's own search field
    if ((event.target as Element).closest?.("[data-variable-picker]")) return;
    touched.current = true;
  };

  const guard = (event: { preventDefault: () => void }) => {
    if (!enabled || !touched.current) return;
    event.preventDefault();
    setAsking(true);
  };

  return {
    closeRef,
    contentProps: {
      onInputCapture: touch,
      onChangeCapture: touch,
      onClickCapture: (event: React.MouseEvent) => {
        if ((event.target as Element).closest?.(SETTING_CONTROL)) touched.current = true;
      },
      onKeyDownCapture: (event: React.KeyboardEvent) => {
        const control = (event.target as Element).closest?.(SETTING_CONTROL);
        if (control && (event.key === "Enter" || event.key === " ")) touched.current = true;
      },
    },
    guard,
    /** Each time the dialog opens: rendered inside it, so it mounts with it */
    onMount: <OnMount run={reset} />,
    // Removed at once, not animated out: closing together with the dialog
    // it would stay behind and take its focus and its Escape key
    confirmation: asking && (
      <AlertDialog open onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              The settings you changed in this window are not saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                // Closes the dialog first, then this is gone with the next render
                touched.current = false;
                closeRef.current?.click();
                setAsking(false);
              }}
            >
              Discard
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  };
};
