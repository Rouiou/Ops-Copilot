import { NextResponse } from "next/server";
import OpenAI from "openai";
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionCreateParamsStreaming,
} from "openai/resources/chat/completions";

export async function GET() {
  const apiKey = process.env.MODELSCOPE_API_KEY;
  const baseURL =
    process.env.MODELSCOPE_BASE_URL ?? "https://api-inference.modelscope.cn/v1";

  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "MODELSCOPE_API_KEY is not set",
        baseURL,
        model: "Qwen/Qwen3-32B",
      },
      { status: 500 },
    );
  }

  try {
    const client = new OpenAI({ apiKey, baseURL });

    // Prefer stream mode for ModelScope compatibility.
    const stream = await client.chat.completions.create({
      model: "Qwen/Qwen3-32B",
      messages: [{ role: "user", content: "Reply with exactly: OK" }],
      stream: true,
      extra_body: { enable_thinking: false },
    } as ChatCompletionCreateParamsStreaming & {
      extra_body: Record<string, unknown>;
    });

    type ChunkLike = {
      choices?: Array<{
        delta?: { content?: string; reasoning_content?: string };
      }>;
    };

    let text = "";
    for await (const chunk of stream as unknown as AsyncIterable<ChunkLike>) {
      const delta = chunk.choices?.[0]?.delta;
      text += delta?.content ?? delta?.reasoning_content ?? "";
    }

    if (!text.trim()) {
      // Fallback to non-stream to capture raw shape for debugging.
      const resp = await client.chat.completions.create({
        model: "Qwen/Qwen3-32B",
        messages: [{ role: "user", content: "Reply with exactly: OK" }],
        extra_body: { enable_thinking: false },
      } as ChatCompletionCreateParamsNonStreaming & {
        extra_body: Record<string, unknown>;
      });

      return NextResponse.json(
        {
          ok: false,
          baseURL,
          model: "Qwen/Qwen3-32B",
          error: "Empty streamed content",
          rawKeys: Object.keys(resp as unknown as Record<string, unknown>),
          raw: resp,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      baseURL,
      model: "Qwen/Qwen3-32B",
      sample: text.trim(),
    });
  } catch (e: unknown) {
    return NextResponse.json(
      {
        ok: false,
        baseURL,
        model: "Qwen/Qwen3-32B",
        error: e instanceof Error ? e.message : String(e),
      },
      { status: 500 },
    );
  }
}

