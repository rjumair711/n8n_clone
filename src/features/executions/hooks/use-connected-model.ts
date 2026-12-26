import { useStore } from "@xyflow/react";
import { isConnectedModel } from "../lib/model-connection";

/**
 * Whether this node is only another node's model (see isConnectedModel).
 * Follows the canvas: it changes as soon as the connection does.
 */
export const useConnectedModel = (id: string, type?: string): boolean =>
  useStore((state) =>
    isConnectedModel({ id, type }, state.edges, (nodeId) => state.nodeLookup.get(nodeId)?.type)
  );
