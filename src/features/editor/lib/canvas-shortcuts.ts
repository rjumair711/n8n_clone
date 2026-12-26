// The canvas's view shortcuts. Pure, so they can be tested; undo and redo
// are in canvas-history.ts.

/** Far enough out to see a workflow of a few hundred nodes. */
export const CANVAS_MIN_ZOOM = 0.05;

/**
 * Shift+1 shows the whole workflow, Shift+2 the selected nodes. By the
 * key's place, not its character: Shift+1 types "!" on one keyboard and
 * "1" on another. Not while typing or while a dialog is open.
 */
export const viewShortcut = (event: {
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  typing: boolean;
  dialogOpen: boolean;
}): "fit" | "selection" | null => {
  if (event.typing || event.dialogOpen) return null;
  if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return null;
  if (event.code === "Digit1") return "fit";
  if (event.code === "Digit2") return "selection";
  return null;
};
