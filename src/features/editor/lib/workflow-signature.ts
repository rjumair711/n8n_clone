// What Save would store of a canvas, as text: two canvases with the same
// signature are the same workflow. Selection, measured sizes and the order
// of the nodes do not count. Pure, so it can be tested.

type SignatureNode = {
  id: string;
  type?: string | null;
  position: { x: number; y: number };
  data?: unknown;
};

type SignatureEdge = {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
};

// Keys in one order, and undefined left out, as JSON stores it
const stable = (_key: string, value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
    : value;

export const workflowSignature = (nodes: SignatureNode[], edges: SignatureEdge[]): string =>
  JSON.stringify(
    [
      nodes
        .map(({ id, type, position, data }) => ({
          id,
          type: type ?? null,
          x: position.x,
          y: position.y,
          data: data ?? {},
        }))
        .sort((a, b) => (a.id < b.id ? -1 : 1)),
      edges
        .map((edge) => [edge.source, edge.sourceHandle ?? null, edge.target, edge.targetHandle ?? null].join("|"))
        .sort(),
    ],
    stable
  );

/**
 * Whether following a link would leave the editor, so unsaved changes have
 * to be asked about. Links to a new tab, downloads and other sites (the
 * browser asks about those itself) do not count.
 */
export const leavesEditor = (
  link: { href: string; target?: string; download?: boolean },
  here: { origin: string; pathname: string },
  event: { button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }
): boolean => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  if (link.download || (link.target && link.target !== "_self")) return false;
  try {
    const url = new URL(link.href);
    return url.origin === here.origin && url.pathname !== here.pathname;
  } catch {
    return false;
  }
};
