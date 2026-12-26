// Tidy Up: arranges the canvas left to right, in columns, without overlaps.
// Nodes plugged into another node's sub-port (an agent's model, parser,
// memory and tools) stay in rows under that node. Only positions change.
// Pure, so it can be tested; the editor makes it one undo step.

import { STICKY_NOTE_TYPE, stickySize, type StickyNoteData } from "./sticky-notes";

type TidyNode = {
  id: string;
  type?: string;
  position: { x: number; y: number };
  data?: unknown;
  measured?: { width?: number; height?: number };
};

type TidyEdge = {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
};

type Rect = { x: number; y: number; width: number; height: number };

const GRID = 10;
const COLUMN_GAP = 80;
const ROW_GAP = 40;
const SUB_COLUMN_GAP = 30;
const SUB_ROW_GAP = 60;
const COMPONENT_GAP = 80;
// More tools than this go on another row under the agent
const MAX_SUBS_PER_ROW = 5;
// The name and description under a node (workflow-node.tsx)
const LABEL_WIDTH = 200;
const LABEL_HEIGHT = 80;
const AGENT_LABEL_HEIGHT = 30;
// The lane kept free for a connection that passes a column
const LANE_HEIGHT = 20;

const SUB_PORT = /^sub-/;
const SUB_PORT_ORDER = ["sub-model", "sub-parser", "sub-memory", "sub-tools"];

const subPortRank = (handle: string | null | undefined) => {
  const index = SUB_PORT_ORDER.findIndex((port) => handle?.startsWith(port));
  return index === -1 ? SUB_PORT_ORDER.length : index;
};

// Outputs from top to bottom: IF's true above false, Switch cases by number
const outputRank = (handle: string | null | undefined) => {
  if (!handle || handle === "true") return 0;
  if (handle === "false") return 1;
  const number = handle.match(/(\d+)$/);
  return number ? Number(number[1]) : 1000;
};

const nodeSize = (node: TidyNode) => ({
  width: node.measured?.width ?? (node.type === "AI_AGENT" ? 260 : 50),
  height: node.measured?.height ?? (node.type === "AI_AGENT" ? 100 : 50),
});

/** The space a node takes with its label: what must not overlap. */
export const nodeFootprint = (node: TidyNode): Rect => {
  const { width, height } = nodeSize(node);
  const agent = node.type === "AI_AGENT";
  const full = agent ? width : Math.max(width, LABEL_WIDTH);
  return {
    x: node.position.x - (full - width) / 2,
    y: node.position.y,
    width: full,
    height: height + (agent ? AGENT_LABEL_HEIGHT : LABEL_HEIGHT),
  };
};

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const boundsOf = (rects: Rect[]): Rect => {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    width: Math.max(...rects.map((r) => r.x + r.width)) - x,
    height: Math.max(...rects.map((r) => r.y + r.height)) - y,
  };
};

// A node with everything plugged into it. Offsets are from the centre of
// the node's footprint (x) and its top (y).
type Block = {
  width: number;
  height: number;
  // Half the height of the node itself: where its connections are
  center: number;
  offsets: Map<string, { x: number; y: number }>;
};

/** Values as close as possible to `wanted`, each at least `gaps[i]` after the one before. */
const spread = (wanted: number[], gaps: number[]): number[] => {
  const shift: number[] = [];
  wanted.forEach((_, i) => shift.push(i === 0 ? 0 : shift[i - 1] + gaps[i]));
  const groups: { sum: number; count: number }[] = [];
  wanted.forEach((value, i) => {
    groups.push({ sum: value - shift[i], count: 1 });
    while (groups.length > 1) {
      const last = groups[groups.length - 1];
      const before = groups[groups.length - 2];
      if (before.sum / before.count <= last.sum / last.count) break;
      groups.splice(-2, 2, { sum: before.sum + last.sum, count: before.count + last.count });
    }
  });
  return groups
    .flatMap(({ sum, count }) => Array<number>(count).fill(sum / count))
    .map((value, i) => value + shift[i]);
};

type Item = { id: string; above: number; below: number; width: number };
type Link = { from: string; to: string; rank: number };

/** The centre of each item, for one group of connected blocks. */
const layoutComponent = (ids: string[], links: Link[], blocks: Map<string, Block>) => {
  const outgoing = new Map<string, Link[]>(ids.map((id) => [id, []]));
  const incoming = new Map<string, number>(ids.map((id) => [id, 0]));
  for (const link of links) {
    outgoing.get(link.from)?.push(link);
    incoming.set(link.to, (incoming.get(link.to) ?? 0) + 1);
  }
  for (const list of outgoing.values()) list.sort((a, b) => a.rank - b.rank);

  // Depth first from the triggers. A connection back to a node that is
  // still open closes a loop and does not decide columns.
  const state = new Map<string, "open" | "done">();
  const finished: string[] = [];
  const forward: Link[] = [];
  const visit = (start: string) => {
    if (state.has(start)) return;
    state.set(start, "open");
    const stack = [{ id: start, next: 0 }];
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const link = outgoing.get(top.id)?.[top.next++];
      if (!link) {
        state.set(top.id, "done");
        finished.push(top.id);
        stack.pop();
      } else if (state.get(link.to) !== "open") {
        forward.push(link);
        if (!state.has(link.to)) {
          state.set(link.to, "open");
          stack.push({ id: link.to, next: 0 });
        }
      }
    }
  };
  for (const id of ids) if (incoming.get(id) === 0) visit(id);
  for (const id of ids) visit(id);
  const order = finished.reverse();

  // Columns: after everything that leads to it. A second trigger goes right
  // before the node it starts, not in the first column.
  const column = new Map<string, number>(ids.map((id) => [id, 0]));
  const forwardFrom = new Map<string, Link[]>();
  const hasInput = new Set<string>();
  for (const link of forward) {
    forwardFrom.set(link.from, [...(forwardFrom.get(link.from) ?? []), link]);
    hasInput.add(link.to);
  }
  for (const id of order) {
    for (const { to } of forwardFrom.get(id) ?? []) {
      column.set(to, Math.max(column.get(to) ?? 0, (column.get(id) ?? 0) + 1));
    }
  }
  for (const id of ids) {
    const next = forwardFrom.get(id);
    if (hasInput.has(id) || !next?.length) continue;
    column.set(id, Math.min(...next.map(({ to }) => column.get(to) ?? 1)) - 1);
  }

  const items = new Map<string, Item>();
  const columns: string[][] = [];
  const place = (item: Item, at: number) => {
    items.set(item.id, item);
    (columns[at] ??= []).push(item.id);
  };
  for (const id of order) {
    const block = blocks.get(id) as Block;
    place(
      { id, above: block.center, below: block.height - block.center, width: block.width },
      column.get(id) ?? 0,
    );
  }

  // Connections that skip columns get a free lane in each of them
  const steps: Link[] = [];
  forward.forEach((link, index) => {
    let from = link.from;
    const end = column.get(link.to) ?? 0;
    for (let at = (column.get(link.from) ?? 0) + 1; at < end; at++) {
      const id = `lane:${index}:${at}`;
      place({ id, above: LANE_HEIGHT / 2, below: LANE_HEIGHT / 2, width: 0 }, at);
      steps.push({ from, to: id, rank: from === link.from ? link.rank : 0 });
      from = id;
    }
    steps.push({ from, to: link.to, rank: from === link.from ? link.rank : 0 });
  });

  const into = new Map<string, Link[]>();
  const outOf = new Map<string, Link[]>();
  for (const step of steps) {
    into.set(step.to, [...(into.get(step.to) ?? []), step]);
    outOf.set(step.from, [...(outOf.get(step.from) ?? []), step]);
  }

  // Fewer crossings: sort each column by where its neighbours are, and keep
  // the best order seen
  const indexOf = (order: string[][]) =>
    new Map(order.flatMap((ids) => ids.map((id, i) => [id, i] as const)));
  const crossings = (candidate: string[][]) => {
    const index = indexOf(candidate);
    let count = 0;
    for (const ids of candidate) {
      const ends = ids
        .flatMap((id) =>
          (outOf.get(id) ?? []).map((step) => ({
            from: index.get(id) ?? 0,
            rank: step.rank,
            to: index.get(step.to) ?? 0,
          })),
        )
        .sort((a, b) => a.from - b.from || a.rank - b.rank || a.to - b.to);
      for (let i = 0; i < ends.length; i++) {
        for (let j = i + 1; j < ends.length; j++) if (ends[i].to > ends[j].to) count++;
      }
    }
    return count;
  };
  let best = columns.map((ids) => [...ids]);
  let fewest = crossings(best);
  let current = best;
  for (let sweep = 0; sweep < 8 && fewest > 0; sweep++) {
    const next = current.map((ids) => [...ids]);
    const leftToRight = sweep % 2 === 0;
    const sequence = leftToRight ? next : [...next].reverse();
    for (const ids of sequence) {
      const index = indexOf(next);
      const weight = new Map(
        ids.map((id, i) => {
          const near = (leftToRight ? into : outOf).get(id) ?? [];
          if (near.length === 0) return [id, i] as const;
          const total = near.reduce(
            (sum, step) =>
              sum + (index.get(leftToRight ? step.from : step.to) ?? 0) + (leftToRight ? Math.min(step.rank, 99) / 100 : 0),
            0,
          );
          return [id, total / near.length] as const;
        }),
      );
      ids.sort((a, b) => (weight.get(a) ?? 0) - (weight.get(b) ?? 0));
    }
    current = next;
    const count = crossings(next);
    if (count < fewest) {
      fewest = count;
      best = next;
    }
  }

  // Heights: in line with the nodes before, then after, without overlaps
  const y = new Map<string, number>();
  const settle = (ids: string[], neighbours: Map<string, Link[]>, side: "from" | "to") => {
    const wanted = ids.map((id) => {
      const known = (neighbours.get(id) ?? []).flatMap((step) => y.get(step[side]) ?? []);
      return known.length > 0 ? known.reduce((a, b) => a + b, 0) / known.length : (y.get(id) ?? 0);
    });
    const gaps = ids.map((id, i) => {
      if (i === 0) return 0;
      return (items.get(ids[i - 1]) as Item).below + ROW_GAP + (items.get(id) as Item).above;
    });
    spread(wanted, gaps).forEach((value, i) => y.set(ids[i], value));
  };
  for (let pass = 0; pass < 3; pass++) {
    for (const ids of best) settle(ids, into, "from");
    for (const ids of [...best].reverse()) settle(ids, outOf, "to");
  }

  const centers = new Map<string, { x: number; y: number }>();
  let left = 0;
  for (const ids of best) {
    const width = Math.max(...ids.map((id) => (items.get(id) as Item).width));
    for (const id of ids) {
      if (blocks.has(id)) centers.set(id, { x: left + width / 2, y: y.get(id) ?? 0 });
    }
    left += width + COLUMN_GAP;
  }
  return centers;
};

/**
 * The same nodes with tidy positions. Returns the list it was given when
 * everything is already in place, so there is nothing to undo or save.
 */
export const tidyUp = <N extends TidyNode>(nodes: N[], edges: TidyEdge[]): N[] => {
  const notes = nodes.filter((node) => node.type === STICKY_NOTE_TYPE);
  const real = nodes.filter((node) => node.type !== STICKY_NOTE_TYPE);
  if (real.length === 0) return nodes;

  const byId = new Map(real.map((node) => [node.id, node]));
  const valid = edges.filter(
    (edge) => byId.has(edge.source) && byId.has(edge.target) && edge.source !== edge.target,
  );

  // A node is a sub-node when all it does is plug into sub-ports
  const parent = new Map<string, string>();
  const isUnder = (id: string, ancestor: string) => {
    for (let at: string | undefined = id; at; at = parent.get(at)) if (at === ancestor) return true;
    return false;
  };
  const children = new Map<string, { id: string; rank: number }[]>();
  for (const node of real) {
    const out = valid.filter((edge) => edge.source === node.id);
    if (out.length === 0 || !out.every((edge) => SUB_PORT.test(edge.targetHandle ?? ""))) continue;
    // Shared by several agents: under the first one
    const edge = out.find(({ target }) => !isUnder(target, node.id));
    if (!edge) continue;
    parent.set(node.id, edge.target);
    children.set(edge.target, [
      ...(children.get(edge.target) ?? []),
      { id: node.id, rank: subPortRank(edge.targetHandle) },
    ]);
  }

  const build = (id: string): Block => {
    const node = byId.get(id) as N;
    const own = nodeFootprint(node);
    const size = nodeSize(node);
    const offsets = new Map([[id, { x: -size.width / 2, y: 0 }]]);
    let width = own.width;
    let height = own.height;
    const subs = [...(children.get(id) ?? [])].sort((a, b) => a.rank - b.rank).map((sub) => build(sub.id));
    for (let i = 0; i < subs.length; i += MAX_SUBS_PER_ROW) {
      const row = subs.slice(i, i + MAX_SUBS_PER_ROW);
      const rowWidth = row.reduce((sum, sub) => sum + sub.width, 0) + SUB_COLUMN_GAP * (row.length - 1);
      const top = height + SUB_ROW_GAP;
      let left = -rowWidth / 2;
      for (const sub of row) {
        for (const [subId, offset] of sub.offsets) {
          offsets.set(subId, { x: left + sub.width / 2 + offset.x, y: top + offset.y });
        }
        left += sub.width + SUB_COLUMN_GAP;
      }
      width = Math.max(width, rowWidth);
      height = top + Math.max(...row.map((sub) => sub.height));
    }
    return { width, height, center: size.height / 2, offsets };
  };

  const roots = real.filter((node) => !parent.has(node.id)).map((node) => node.id);
  const blocks = new Map(roots.map((id) => [id, build(id)]));
  const rootOf = (id: string) => {
    let at = id;
    for (let up = parent.get(at); up; up = parent.get(at)) at = up;
    return at;
  };

  // The connections between blocks, each pair of nodes once
  const links = new Map<string, Link>();
  for (const edge of valid) {
    const from = rootOf(edge.source);
    const to = rootOf(edge.target);
    const key = `${from}|${to}`;
    if (from !== to && !links.has(key)) links.set(key, { from, to, rank: outputRank(edge.sourceHandle) });
  }

  // Separate workflows on one canvas go under each other, in the order they
  // are in now
  const group = new Map(roots.map((id) => [id, id]));
  const leader = (id: string): string => {
    let at = id;
    while (group.get(at) !== at) at = group.get(at) as string;
    return at;
  };
  for (const { from, to } of links.values()) group.set(leader(from), leader(to));
  const components = new Map<string, string[]>();
  for (const id of roots) components.set(leader(id), [...(components.get(leader(id)) ?? []), id]);
  const topOf = (ids: string[]) => Math.min(...ids.map((id) => (byId.get(id) as N).position.y));
  const stacked = [...components.values()].sort((a, b) => topOf(a) - topOf(b));

  const placed = new Map<string, { x: number; y: number }>();
  let top = 0;
  for (const ids of stacked) {
    const inside = new Set(ids);
    const centers = layoutComponent(ids, [...links.values()].filter((link) => inside.has(link.from)), blocks);
    const highest = Math.min(...ids.map((id) => (centers.get(id)?.y ?? 0) - (blocks.get(id) as Block).center));
    let bottom = top;
    for (const [id, center] of centers) {
      const block = blocks.get(id) as Block;
      const blockTop = top + center.y - block.center - highest;
      for (const [nodeId, offset] of block.offsets) {
        placed.set(nodeId, { x: center.x + offset.x, y: blockTop + offset.y });
      }
      bottom = Math.max(bottom, blockTop + block.height);
    }
    top = bottom + COMPONENT_GAP;
  }

  // The top left corner stays where it is, on the grid
  const snap = (value: number) => Math.round(value / GRID) * GRID;
  const originX = snap(Math.min(...real.map((node) => node.position.x)));
  const originY = snap(Math.min(...real.map((node) => node.position.y)));
  const minX = Math.min(...[...placed.values()].map((at) => at.x));
  const minY = Math.min(...[...placed.values()].map((at) => at.y));
  const target = new Map(
    [...placed].map(([id, at]) => [id, { x: originX + snap(at.x - minX), y: originY + snap(at.y - minY) }]),
  );

  // A note moves with the nodes it lies behind. One that lies behind none
  // stays, unless nodes are there now: then it goes above the workflow.
  const footprints = real.map((node) =>
    nodeFootprint({ ...node, position: target.get(node.id) as { x: number; y: number } }),
  );
  let freeX = originX;
  for (const note of notes) {
    const size = stickySize(note.data as StickyNoteData);
    const area = { ...note.position, ...size };
    const covered = real.filter((node) => {
      const { width, height } = nodeSize(node);
      const x = node.position.x + width / 2;
      const y = node.position.y + height / 2;
      return x > area.x && x < area.x + area.width && y > area.y && y < area.y + area.height;
    });
    if (covered.length > 0) {
      const before = boundsOf(covered.map(nodeFootprint));
      const after = boundsOf(
        covered.map((node) => nodeFootprint({ ...node, position: target.get(node.id) as { x: number; y: number } })),
      );
      target.set(note.id, {
        x: note.position.x + snap(after.x - before.x),
        y: note.position.y + snap(after.y - before.y),
      });
    } else if (footprints.some((rect) => overlaps(rect, area))) {
      target.set(note.id, { x: freeX, y: originY - size.height - ROW_GAP });
      freeX += size.width + ROW_GAP;
    }
  }

  let changed = false;
  const result = nodes.map((node) => {
    const position = target.get(node.id);
    if (!position || (position.x === node.position.x && position.y === node.position.y)) return node;
    changed = true;
    return { ...node, position };
  });
  return changed ? result : nodes;
};
