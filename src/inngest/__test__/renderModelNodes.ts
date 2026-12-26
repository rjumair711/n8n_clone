// Run by modelNodeChecks.ts in its own process: the HTML of every model
// node on a canvas, for each of the cases it is given as JSON.

import { ReactFlowProvider } from "@xyflow/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpLink } from "@trpc/client";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TRPCProvider } from "@/trpc/client";
import type { ModelCase } from "./modelNodeChecks";

const { createElement } = React;
// tsx compiles JSX to React.createElement; Next.js needs no import for it
Object.assign(globalThis, { React });

const main = async () => {
  const { GeminiNode } = await import("@/features/executions/components/gemini/node");
  const { OpenAINode } = await import("@/features/executions/components/openai/node");
  const { AnthropicNode } = await import("@/features/executions/components/anthropic/node");
  const { ChatModelNode, DeepSeekNode, KimiNode, QwenNode } = await import(
    "@/features/executions/components/core/nodes"
  );
  const components: Record<string, React.ComponentType<any>> = {
    GEMINI: GeminiNode,
    OPENAI: OpenAINode,
    ANTHROPIC: AnthropicNode,
    CHAT_MODEL: ChatModelNode,
    DEEPSEEK: DeepSeekNode,
    KIMI: KimiNode,
    QWEN: QwenNode,
  };
  // Rendering on the server sends no request
  const trpcClient = createTRPCClient<any>({ links: [httpLink({ url: "http://127.0.0.1:9" })] });

  const render = ({ nodes, edges }: ModelCase) => {
    const [model] = nodes;
    const Component = components[model.type];
    const queryClient = new QueryClient();
    return renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(
          TRPCProvider as React.ComponentType<any>,
          { trpcClient, queryClient },
          createElement(
            ReactFlowProvider,
            {
              initialNodes: nodes.map((node) => ({ ...node, position: { x: 0, y: 0 } })),
              initialEdges: edges.map((edge, index) => ({ ...edge, id: String(index) })),
              children: createElement(Component, { id: model.id, type: model.type, data: model.data }),
            },
          ),
        ),
      ),
    );
  };

  console.log(JSON.stringify((JSON.parse(process.argv[2]) as ModelCase[]).map(render)));
};

main().then(() => process.exit(0));
