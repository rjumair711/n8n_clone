// The editor's Tidy Up and view shortcuts. Part of testCoreNodes.ts; also
// runs alone, in seconds:
//   npx tsx --conditions=react-server src/inngest/__test__/editorCanvasChecks.ts

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { emptyHistory, recordChange, redoChange, undoChange } from "@/features/editor/lib/canvas-history";
import { viewShortcut } from "@/features/editor/lib/canvas-shortcuts";
import { nodeFootprint, tidyUp } from "@/features/editor/lib/tidy-up";
import { workflowSignature } from "@/features/editor/lib/workflow-signature";

type Test = (name: string, fn: () => unknown) => Promise<void>;

type N = {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
  measured?: { width: number; height: number };
};
type E = { source: string; target: string; sourceHandle?: string; targetHandle?: string };

const node = (id: string, x = 0, y = 0, type = "SET_VARIABLE", data = {}): N => ({
  id,
  type,
  position: { x, y },
  data,
  measured: type === "AI_AGENT" ? { width: 260, height: 100 } : { width: 42, height: 42 },
});
const edge = (source: string, target: string, sourceHandle = "source-1", targetHandle = "target-1"): E => ({
  source,
  target,
  sourceHandle,
  targetHandle,
});
const at = (nodes: N[], id: string) => {
  const found = nodes.find((n) => n.id === id);
  assert.ok(found, id);
  return found.position;
};
const middle = (nodes: N[], id: string) => {
  const found = nodes.find((n) => n.id === id) as N;
  return found.position.y + (found.measured?.height ?? 0) / 2;
};
const assertNoOverlap = (nodes: N[]) => {
  const rects = nodes.filter((n) => n.type !== "STICKY_NOTE").map((n) => ({ id: n.id, ...nodeFootprint(n) }));
  for (const [i, a] of rects.entries()) {
    for (const b of rects.slice(i + 1)) {
      const apart =
        a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
      assert.ok(apart, `${a.id} overlaps ${b.id}`);
    }
  }
};

// A trigger, an agent with a model, a parser, a memory and seven tools, an
// IF whose branches meet again, a loop, a second trigger and a separate
// workflow, all in one pile
const bigCanvas = () => {
  const ids = ["trigger", "if", "a", "b", "b2", "merge", "loop", "body", "end", "trigger2", "solo1", "solo2"];
  const subs = ["memory", "tool1", "tool2", "tool3", "tool4", "tool5", "tool6", "tool7", "parser", "model"];
  const nodes = [
    ...ids.map((id, i) => node(id, 13 + (i % 3), 27 + (i % 2))),
    node("agent", 20, 20, "AI_AGENT"),
    ...subs.map((id) => node(id, 5, 5)),
  ];
  const port = (id: string) => (id.startsWith("tool") ? "sub-tools" : `sub-${id}`);
  const edges = [
    ...subs.map((id) => edge(id, "agent", "source-1", port(id))),
    edge("trigger", "agent", "source-1", "flow-in"),
    edge("agent", "if", "flow-out"),
    edge("if", "b", "false"),
    edge("if", "a", "true"),
    edge("b", "b2"),
    edge("a", "merge"),
    edge("b2", "merge"),
    edge("merge", "loop"),
    edge("loop", "body", "loop"),
    edge("body", "loop"),
    edge("loop", "end", "done"),
    edge("trigger2", "merge"),
    edge("solo1", "solo2"),
  ];
  return { nodes, edges, subs };
};

export const editorCanvasChecks = async (test: Test) => {
  await test("tidy up: left to right, no overlaps, agent parts under their agent", () => {
    const { nodes, edges, subs } = bigCanvas();
    const before = structuredClone(nodes);
    const tidy = tidyUp(nodes, edges);
    // The canvas it was given is not touched: undo needs it
    assert.deepEqual(nodes, before);
    assertNoOverlap(tidy);

    // Every connection goes right, except the one that closes the loop
    for (const { source, target, targetHandle } of edges) {
      if (targetHandle?.startsWith("sub-") || source === "body") continue;
      assert.ok(at(tidy, source).x < at(tidy, target).x, `${source} before ${target}`);
    }
    // True above false
    assert.ok(at(tidy, "a").y < at(tidy, "b").y);

    const agent = nodeFootprint(tidy.find((n) => n.id === "agent") as N);
    for (const id of subs) assert.ok(at(tidy, id).y >= agent.y + agent.height, `${id} under the agent`);
    // Model, parser, memory, tools, as the agent's ports are
    const [model, parser, memory, tool] = ["model", "parser", "memory", "tool1"].map((id) => at(tidy, id).x);
    assert.ok(model < parser && parser < memory && memory < tool);

    // On the grid, and only positions change
    for (const [i, n] of tidy.entries()) {
      assert.equal(n.position.x % 10, 0);
      assert.equal(n.position.y % 10, 0);
      assert.deepEqual({ ...n, position: 0 }, { ...nodes[i], position: 0 });
    }
    // Again changes nothing: the same list, so no undo step and no save
    assert.equal(tidyUp(tidy, edges), tidy);
  });

  await test("tidy up: a straight line stays straight; odd canvases are safe", () => {
    const line = tidyUp(
      [node("t", 100, 300), node("agent", 0, 0, "AI_AGENT"), node("model", 0, 0), node("z", 50, 900)],
      [edge("t", "agent"), edge("model", "agent", "source-1", "sub-model"), edge("agent", "z")],
    );
    assert.ok(Math.abs(middle(line, "t") - middle(line, "agent")) <= 5);
    assert.ok(Math.abs(middle(line, "agent") - middle(line, "z")) <= 5);

    assert.deepEqual(tidyUp([], []), []);
    // A connection to a node that is gone, to itself, and a circle
    const circle = tidyUp(
      [node("a"), node("b"), node("c")],
      [edge("a", "b"), edge("b", "c"), edge("c", "a"), edge("a", "a"), edge("a", "gone")],
    );
    assertNoOverlap(circle);
    // An agent used as a tool of another, a model both share, and a circle
    // of tools (made by hand)
    const nested = tidyUp(
      [node("one", 0, 0, "AI_AGENT"), node("two", 0, 0, "AI_AGENT"), node("shared"), node("x"), node("y")],
      [
        edge("two", "one", "flow-out", "sub-tools"),
        edge("shared", "one", "source-1", "sub-model"),
        edge("shared", "two", "source-1", "sub-model"),
        edge("x", "y", "source-1", "sub-tools"),
        edge("y", "x", "source-1", "sub-tools"),
      ],
    );
    assertNoOverlap(nested);
    assert.ok(at(nested, "two").y > at(nested, "one").y);
    // Not measured yet
    assertNoOverlap(tidyUp([node("a"), node("b")].map(({ measured: _, ...n }) => n), [edge("a", "b")]));

    // 300 nodes, quickly
    const many = Array.from({ length: 300 }, (_, i) => node(`n${i}`));
    const chain = many.slice(1).map((n, i) => edge(`n${Math.floor(i / 2)}`, n.id));
    const started = performance.now();
    assertNoOverlap(tidyUp(many, chain));
    assert.ok(performance.now() - started < 3000, "slow");
  });

  await test("tidy up: sticky notes stay with the nodes they lie behind", () => {
    const nodes = [
      node("a", 500, 500),
      node("b", 0, 0),
      node("note", 480, 480, "STICKY_NOTE", { width: 240, height: 160 }),
      node("away", 5000, 5000, "STICKY_NOTE", {}),
      node("inTheWay", 210, 0, "STICKY_NOTE", {}),
    ];
    const edges = [edge("b", "a")];
    const tidy = tidyUp(nodes, edges);
    assert.deepEqual(at(tidy, "away"), { x: 5000, y: 5000 });
    assert.deepEqual(
      { x: at(tidy, "note").x - at(tidy, "a").x, y: at(tidy, "note").y - at(tidy, "a").y },
      { x: -20, y: -20 },
    );
    assert.ok(at(tidy, "inTheWay").y < 0, "moved above the workflow");
    assert.equal(tidyUp(tidy, edges), tidy);
    // Only notes: nothing to arrange
    const notes = [node("n", 3, 3, "STICKY_NOTE")];
    assert.equal(tidyUp(notes, []), notes);
  });

  await test("tidy up: one undo step, unsaved until undone", () => {
    const { nodes, edges } = bigCanvas();
    const saved = workflowSignature(nodes, edges);
    const history = recordChange(emptyHistory<N, E>(), { nodes, edges });
    const tidy = tidyUp(nodes, edges);
    assert.notEqual(workflowSignature(tidy, edges), saved);
    assert.equal(history.past.length, 1);

    const undone = undoChange(history, { nodes: tidy, edges });
    assert.equal(undone.snapshot?.nodes, nodes);
    assert.equal(workflowSignature(undone.snapshot?.nodes ?? [], edges), saved);
    assert.equal(undone.history.past.length, 0);
    assert.equal(redoChange(undone.history, { nodes, edges }).snapshot?.nodes, tidy);
  });

  await test("canvas: Shift+1 and Shift+2, not while typing or in a dialog", () => {
    const press = (code: string, extra = {}) =>
      viewShortcut({
        code,
        shiftKey: true,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        typing: false,
        dialogOpen: false,
        ...extra,
      });
    assert.equal(press("Digit1"), "fit");
    assert.equal(press("Digit2"), "selection");
    assert.equal(press("Digit3"), null);
    for (const off of [
      { shiftKey: false },
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { typing: true },
      { dialogOpen: true },
    ]) {
      assert.equal(press("Digit1", off), null, JSON.stringify(off));
      assert.equal(press("Digit2", off), null, JSON.stringify(off));
    }
  });
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  editorCanvasChecks(async (name, fn) => {
    await fn();
    console.log(`  ok  ${name}`);
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
