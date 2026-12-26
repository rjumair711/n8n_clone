"use client";

import { useEffect, useState } from "react";
import { viewShortcut } from "../lib/canvas-shortcuts";

/** Typing in a field, or working in a dialog: the canvas keys stay off. */
export const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
    !!target.closest("[role=dialog], [role=alertdialog]"));

const isDialogOpen = () =>
  document.querySelector("[role=dialog], [role=alertdialog], [role=menu]") !== null;

/** Shift+1 and Shift+2. */
export const useViewShortcuts = (onView: (view: "fit" | "selection") => void) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const view = viewShortcut({
        code: event.code,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        typing: isTypingTarget(event.target),
        dialogOpen: isDialogOpen(),
      });
      if (!view) return;
      event.preventDefault();
      onView(view);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onView]);
};

/**
 * Whether Space is held to pan. React Flow pans with Space by itself, but
 * not from a node (a drag there moves the node); the editor uses this to
 * let the pointer through to the canvas under it.
 */
export const useSpaceHeld = () => {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    let down = false;
    let dragged = false;
    const release = () => {
      down = false;
      dragged = false;
      setHeld(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || down || isTypingTarget(event.target) || isDialogOpen()) return;
      down = true;
      setHeld(true);
    };
    const onPointerDown = () => {
      if (down) dragged = true;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !down) return;
      // Space also presses the button that has the focus (Undo, Tidy Up),
      // when it is let go. Not after it was held to pan.
      if (dragged) event.preventDefault();
      release();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("blur", release);
    };
  }, []);

  return held;
};
