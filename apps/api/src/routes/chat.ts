import { Hono } from "hono";
import { stream as honoStream } from "hono/streaming";
import type Anthropic from "@anthropic-ai/sdk";
import { randomUUID } from "node:crypto";
import { getClient } from "../lib/llm.js";
import { env } from "../lib/env.js";
import { COMPANION_SYSTEM_PROMPT } from "../lib/prompts.js";
import { generateImage } from "../lib/image.js";

export const chat = new Hono();

// assistant-ui 发来的消息形状（role + content，content 可能是 string 或 parts 数组）
type IncomingPart =
  | { type: "text"; text: string }
  | { type: string; [k: string]: unknown };
type IncomingMessage = {
  role: "user" | "assistant" | "system" | string;
  content: string | IncomingPart[];
};
type IncomingBody = { messages: IncomingMessage[] };

// 把 incoming content 归一化为 Anthropic 可接受的 text blocks
function toAnthropicContent(
  content: string | IncomingPart[],
): Anthropic.Messages.TextBlockParam[] {
  if (typeof content === "string") {
    return [{ type: "text", text: content }];
  }
  return content
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => ({ type: "text", text: p.text }));
}

// 从 incoming messages 中提取 system 文本，拼到默认 system prompt 之后
function splitMessages(messages: IncomingMessage[]): {
  system: string;
  chat: Anthropic.Messages.MessageParam[];
} {
  const systemTexts: string[] = [COMPANION_SYSTEM_PROMPT];
  const chat: Anthropic.Messages.MessageParam[] = [];

  for (const m of messages) {
    if (m.role === "system") {
      const text =
        typeof m.content === "string"
          ? m.content
          : m.content
              .filter(
                (p): p is { type: "text"; text: string } => p.type === "text",
              )
              .map((p) => p.text)
              .join("\n");
      if (text.trim()) systemTexts.push(text);
      continue;
    }
    if (m.role !== "user" && m.role !== "assistant") continue;
    chat.push({
      role: m.role,
      content: toAnthropicContent(m.content),
    });
  }

  return { system: systemTexts.join("\n\n"), chat };
}

// LLM 可调用的工具定义
const TOOLS: Anthropic.Messages.Tool[] = [
  {
    name: "create_affirmation_card",
    description:
      "当用户情绪已经足够清晰时，一次性生成一张完整情绪卡片。不要每一轮都调用，只在情绪信号明确时使用。",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "一句温暖的肯定语，15-30 字" },
        imagePrompt: {
          type: "string",
          description:
            "用于生成配图的画面描述，偏意象、光线、氛围，少用具体人物",
        },
      },
      required: ["text", "imagePrompt"],
    },
  },
];

chat.post("/", async (c) => {
  const body = await c.req
    .json<IncomingBody>()
    .catch((): IncomingBody => ({ messages: [] }));
  const { system, chat: messages } = splitMessages(body.messages ?? []);

  const client = getClient();

  c.header("Content-Type", "application/x-ndjson; charset=utf-8");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Transfer-Encoding", "chunked");

  return honoStream(c, async (stream) => {
    const toolBuf = new Map<
      number,
      { id: string; name: string; json: string }
    >();

    const write = (obj: unknown) => stream.write(JSON.stringify(obj) + "\n");

    const llmStream = await client.messages.create({
      model: env.LLM_MODEL,
      max_tokens: 1024,
      system,
      messages,
      tools: TOOLS,
      stream: true,
    });

    for await (const event of llmStream) {
      if (event.type === "content_block_start") {
        if (event.content_block.type === "tool_use") {
          toolBuf.set(event.index, {
            id: event.content_block.id,
            name: event.content_block.name,
            json: "",
          });
        }
        continue;
      }

      if (event.type === "content_block_delta") {
        if (event.delta.type === "text_delta") {
          await write({ type: "text", delta: event.delta.text });
        } else if (event.delta.type === "input_json_delta") {
          const entry = toolBuf.get(event.index);
          if (entry) entry.json += event.delta.partial_json;
        }
        continue;
      }

      if (event.type === "content_block_stop") {
        const entry = toolBuf.get(event.index);
        if (!entry) continue;
        toolBuf.delete(event.index);

        let args: Record<string, unknown> = {};
        try {
          args = entry.json ? JSON.parse(entry.json) : {};
        } catch (err) {
          console.error("tool args parse failed", entry.name, entry.json, err);
          continue;
        }

        if (entry.name === "create_affirmation_card") {
          const text = String(args.text ?? "").trim();
          const imagePrompt = String(args.imagePrompt ?? "").trim();
          if (!text || !imagePrompt) continue;
          const cardId = randomUUID();
          try {
            const url = await generateImage(imagePrompt);
            await write({
              type: "card",
              card: { id: cardId, text },
            });
            await write({ type: "image", cardId, url });
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            console.error("image gen failed:", message);
            await write({ type: "image_error", message });
          }
        }
      }
    }
  });
});
