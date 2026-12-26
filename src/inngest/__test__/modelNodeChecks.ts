// A model node (Gemini, OpenAI, Chat Model...) plugged into a model port:
// what it says on the canvas, and when it counts as connected. Part of
// testCoreNodes.ts; also runs alone:
// npx tsx --conditions=react-server src/inngest/__test__/modelNodeChecks.ts

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isConnectedModel, MODEL_NODE_PROVIDERS } from "@/features/executions/lib/model-connection";
import { buildGraph } from "../engine";

type Test = (name: string, fn: () => unknown) => Promise<void>;

export type ModelCase = {
  // The model node first
  nodes: { id: string; type: string; data: Record<string, unknown> }[];
  edges: { source: string; target: string; targetHandle: string }[];
};

type Link = [target: "agent" | "router" | "step", port: string];

const canvas = (type: string, data: Record<string, unknown>, links: Link[]): ModelCase => ({
  nodes: [
    { id: "model", type, data },
    { id: "agent", type: "AI_AGENT", data: {} },
    { id: "router", type: "MODEL_ROUTER", data: {} },
    { id: "step", type: "SLACK", data: {} },
  ],
  edges: links.map(([target, targetHandle]) => ({ source: "model", target, targetHandle })),
});

const TYPES = Object.keys(MODEL_NODE_PROVIDERS);
const AGENT: Link[] = [["agent", "sub-model"]];
const STEP: Link[] = [["step", "target-1"]];

export const modelNodeChecks = async (test: Test) => {
  await test("model node: connected as a model, it needs only its credential", () => {
    const set = { credentialId: "c1", model: "some-model" };
    // [case, what the label has to say, or not say]
    const cases: { name: string; at: ModelCase; has: string; not?: string }[] = TYPES.flatMap((type) => [
      { name: `${type} connected`, at: canvas(type, set, AGENT), has: "some-model", not: "Not Configured" },
      { name: `${type} connected, no credential`, at: canvas(type, { model: "some-model" }, AGENT), has: "Not Configured" },
    ]);
    for (const [type, model, label] of [
      ["GEMINI", "gemini-2.5-flash", "gemini-2.5-flash: Hello"],
      ["OPENAI", "gpt-4o-mini", "gpt-4o-mini: Hello"],
      ["ANTHROPIC", "claude-sonnet-5-5", "claude-sonnet-5-5: Hello"],
    ]) {
      cases.push(
        { name: `${type} default model`, at: canvas(type, { credentialId: "c1" }, AGENT), has: model, not: "Not Configured" },
        // As a step, everything as it was
        { name: `${type} step, no prompt`, at: canvas(type, set, STEP), has: "Not Configured" },
        { name: `${type} step`, at: canvas(type, { ...set, userPrompt: "Hello" }, STEP), has: label },
        { name: `${type} alone`, at: canvas(type, set, []), has: "Not Configured" },
        { name: `${type} model and step`, at: canvas(type, set, [...AGENT, ...STEP]), has: "Not Configured" },
      );
    }

    // React's own build has no contexts under --conditions=react-server
    const output = execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        fileURLToPath(new URL("./renderModelNodes.ts", import.meta.url)),
        JSON.stringify(cases.map(({ at }) => at)),
      ],
      { encoding: "utf8", env: { ...process.env, NODE_OPTIONS: "" } },
    );
    const pages = JSON.parse(output.trim().split("\n").at(-1) ?? "") as string[];

    assert.equal(pages.length, cases.length);
    cases.forEach(({ name, has, not }, index) => {
      assert.ok(pages[index].includes(has), `${name}: "${has}" is missing`);
      if (not) assert.ok(!pages[index].includes(not), `${name}: says "${not}"`);
    });
  });

  await test("model node: connected means the same as when the workflow runs", () => {
    const check = (links: Link[], expected: boolean) => {
      for (const type of TYPES) {
        const { nodes, edges } = canvas(type, {}, links);
        const typeOf = (id: string) => nodes.find((node) => node.id === id)?.type;
        const name = `${type} ${JSON.stringify(links)}`;
        assert.equal(isConnectedModel(nodes[0], edges, typeOf), expected, name);

        const graph = buildGraph(
          nodes,
          edges.map((edge) => ({
            fromNodeId: edge.source,
            toNodeId: edge.target,
            fromOutput: "source-1",
            toInput: edge.targetHandle,
          })),
        );
        assert.equal(!graph.order.includes("model"), expected, `${name}, engine`);
      }
    };
    check(AGENT, true);
    check([["router", "sub-model-cheap"]], true);
    check([["agent", "sub-model"], ["router", "sub-model-strong"]], true);
    // Agent workflows from before the ports had names
    check([["agent", "target-1"]], true);
    check([], false);
    check(STEP, false);
    check([...AGENT, ...STEP], false);

    const typeOf = (id: string) => (id === "gone" ? undefined : "AI_AGENT");
    const to = (target: string, targetHandle: string) => [{ source: "model", target, targetHandle }];
    const model = { id: "model", type: "GEMINI" };
    // A tool is called with the node's own prompt
    assert.equal(isConnectedModel(model, to("agent", "sub-tools"), typeOf), false);
    assert.equal(isConnectedModel(model, to("gone", "sub-model"), typeOf), false);
    assert.equal(isConnectedModel({ id: "model", type: "SLACK" }, to("agent", "sub-model"), typeOf), false);
  });

  await test("model node: connected, its settings have a note instead of the prompts", () => {
    const read = (file: string) =>
      readFileSync(`src/features/executions/components/${file}`, "utf8").replace(/\s+/g, " ");
    assert.match(read("connected-prompt-note.tsx"), /The connected node provides the prompt\./);
    for (const node of ["gemini", "openai", "anthropic"]) {
      const dialog = read(`${node}/dialog.tsx`);
      const [before, after] = dialog.split("{connected ? ( <ConnectedPromptNote /> ) : (");
      assert.ok(after, node);
      for (const field of ["systemPrompt", "userPrompt"]) {
        assert.ok(!before.includes(`name="${field}"`) && after.includes(`name="${field}"`), `${node} ${field}`);
      }
    }
    const shared = read("integration-dialog.tsx");
    assert.match(shared, /!\(connected && PROMPT_FIELDS\.includes\(field\.name\)\)/);
    assert.match(shared, /\{connected \? <ConnectedPromptNote \/> : \(/);
  });
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  modelNodeChecks(async (name, fn) => {
    await fn();
    console.log(`  ok  ${name}`);
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
