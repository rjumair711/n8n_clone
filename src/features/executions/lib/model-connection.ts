// A model node (OpenAI, Gemini, Chat Model...) that is plugged into a model
// port: the node it is plugged into brings the prompt, so the model node
// needs only its credential. No server-only imports: the editor uses this.

import { withDedicatedProvider } from "./chat-model-providers";

// "COMPATIBLE" is the Chat Model node (OpenRouter, Groq, Ollama and so on)
// and the DeepSeek, Kimi and Qwen nodes built on it
export type ModelProvider = "OPENAI" | "ANTHROPIC" | "GEMINI" | "COMPATIBLE";

// Node types that can be plugged into a Chat Model port
export const MODEL_NODE_PROVIDERS: Record<string, ModelProvider> = {
  OPENAI: "OPENAI",
  ANTHROPIC: "ANTHROPIC",
  GEMINI: "GEMINI",
  CHAT_MODEL: "COMPATIBLE",
  DEEPSEEK: "COMPATIBLE",
  KIMI: "COMPATIBLE",
  QWEN: "COMPATIBLE",
};

// Same defaults the standalone model nodes use
export const DEFAULT_MODELS: Record<ModelProvider, string> = {
  OPENAI: "gpt-4o-mini",
  ANTHROPIC: "claude-sonnet-5-5",
  GEMINI: "gemini-2.5-flash",
  // The Chat Model node always names its model
  COMPATIBLE: "",
};

// Settings that are only used when a model node runs as a step
export const PROMPT_FIELDS = ["systemPrompt", "userPrompt"];

type ModelEdge = { source: string; target: string; targetHandle?: string | null };

/**
 * Whether a node only serves as another node's model. The same rule as the
 * engine's (buildGraph in src/inngest/engine.ts): every connection leaving
 * it goes to a model port. A model that also feeds a normal step, or is an
 * agent's tool, still runs with its own prompt.
 */
export const isConnectedModel = (
  node: { id: string; type?: string },
  edges: ModelEdge[],
  // Undefined for a node that is no longer on the canvas
  typeOf: (nodeId: string) => string | undefined
): boolean => {
  if (!node.type || !(node.type in MODEL_NODE_PROVIDERS)) return false;

  const outputs = edges.filter(
    (edge) => edge.source === node.id && typeOf(edge.target) !== undefined
  );

  return (
    outputs.length > 0 &&
    outputs.every((edge) => {
      const port = edge.targetHandle ?? "";

      return (
        // "sub-model", and the Model Router's "-cheap" and "-strong"
        port.startsWith("sub-model") ||
        // Older agent workflows connected the model without naming the port
        (typeOf(edge.target) === "AI_AGENT" && !port.startsWith("sub-"))
      );
    })
  );
};

/** The model a model node calls: the one it names, or its default. */
export const getModelName = (
  nodeType: string,
  nodeData: Record<string, unknown> = {}
): string => {
  const data: Record<string, unknown> = withDedicatedProvider(nodeType, nodeData);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

  return (
    text(data.model) ||
    text(data.modelName) ||
    DEFAULT_MODELS[MODEL_NODE_PROVIDERS[nodeType]] ||
    ""
  );
};
