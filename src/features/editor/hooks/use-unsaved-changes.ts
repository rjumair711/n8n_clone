"use client";

import { atom, useAtomValue, useSetAtom, useStore } from "jotai";
import { useCallback, useEffect } from "react";
import type { Edge, Node } from "@xyflow/react";
import { useUpdateWorkflow } from "@/features/workflows/hooks/use-workflows";
import { editorAtom } from "../store/atoms";
import { workflowSignature } from "../lib/workflow-signature";

// The canvas as it was last saved (or opened); null outside the editor
const savedSignatureAtom = atom<string | null>(null);
const unsavedAtom = atom(false);

const CHECK_DELAY_MS = 250;

export const useHasUnsavedChanges = () => useAtomValue(unsavedAtom);

/** Used once, by the editor: keeps track of whether the canvas differs from what is saved. */
export const useTrackUnsavedChanges = (nodes: Node[], edges: Edge[]) => {
  const store = useStore();
  const setUnsaved = useSetAtom(unsavedAtom);

  // The canvas the editor opened with
  useEffect(() => {
    store.set(savedSignatureAtom, workflowSignature(nodes, edges));
    setUnsaved(false);
    return () => {
      store.set(savedSignatureAtom, null);
      setUnsaved(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, setUnsaved]);

  // Not on every move of a drag
  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = store.get(savedSignatureAtom);
      setUnsaved(saved !== null && workflowSignature(nodes, edges) !== saved);
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [nodes, edges, store, setUnsaved]);
};

/** Saving the canvas: the Save button, Execute (only when needed) and "Save and leave". */
export const useSaveCanvas = (workflowId: string) => {
  const store = useStore();
  const { mutateAsync, isPending } = useUpdateWorkflow();

  /** False when it could not be saved; the error was shown. */
  const save = useCallback(
    async ({ onlyIfChanged = false } = {}): Promise<boolean> => {
      const editor = store.get(editorAtom);
      if (!editor) return false;

      const nodes = editor.getNodes();
      const edges = editor.getEdges();
      const signature = workflowSignature(nodes, edges);
      if (onlyIfChanged && signature === store.get(savedSignatureAtom)) return true;

      try {
        await mutateAsync({ id: workflowId, nodes, edges });
      } catch {
        return false;
      }

      // What was sent: an edit made while saving is still unsaved
      store.set(savedSignatureAtom, signature);
      store.set(
        unsavedAtom,
        workflowSignature(editor.getNodes(), editor.getEdges()) !== signature
      );
      return true;
    },
    [store, mutateAsync, workflowId]
  );

  return { save, isSaving: isPending };
};
