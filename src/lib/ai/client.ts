import "server-only";
import OpenAI, {
  APIConnectionError,
  APIError,
  AuthenticationError,
  RateLimitError,
} from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { OPENAI_MAX_RETRIES, OPENAI_TIMEOUT_MS } from "@/lib/ai/config";
import { getOpenAIServerEnv } from "@/lib/env";

let cachedClient: OpenAI | null = null;
let cachedKey: string | null = null;

export function isOpenAIConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0);
}

export function getOpenAIClient(): { client: OpenAI; defaultModel: string } {
  const { OPENAI_API_KEY, OPENAI_MODEL } = getOpenAIServerEnv();

  if (!cachedClient || cachedKey !== OPENAI_API_KEY) {
    cachedClient = new OpenAI({
      apiKey: OPENAI_API_KEY,
      timeout: OPENAI_TIMEOUT_MS,
      maxRetries: OPENAI_MAX_RETRIES,
    });
    cachedKey = OPENAI_API_KEY;
  }

  return { client: cachedClient, defaultModel: OPENAI_MODEL };
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export async function invokeStructuredCompletion<TSchema extends z.ZodTypeAny>(params: {
  schema: TSchema;
  schemaName: string;
  systemPrompt: string;
  userPrompt: string;
  model?: string;
}): Promise<{
  data: z.infer<TSchema>;
  modelUsed: string;
  usage: TokenUsage | null;
}> {
  const { client, defaultModel } = getOpenAIClient();
  const modelToUse = params.model ?? defaultModel;

  const completion = await client.chat.completions.parse({
    model: modelToUse,
    temperature: 0.2,
    messages: [
      { role: "system", content: params.systemPrompt },
      { role: "user", content: params.userPrompt },
    ],
    response_format: zodResponseFormat(params.schema, params.schemaName),
  });

  const choice = completion.choices[0];
  if (!choice) {
    throw new Error("OpenAI returned an empty completion response.");
  }

  if (choice.message.refusal) {
    throw new Error(`Generation declined by model policy: ${choice.message.refusal}`);
  }

  if (!choice.message.parsed) {
    throw new Error("Model output did not match the required structured schema.");
  }

  const validated = params.schema.parse(choice.message.parsed);
  const usage: TokenUsage | null = completion.usage
    ? {
        promptTokens: completion.usage.prompt_tokens,
        completionTokens: completion.usage.completion_tokens,
        totalTokens: completion.usage.total_tokens,
      }
    : null;

  return {
    data: validated,
    modelUsed: completion.model ?? modelToUse,
    usage,
  };
}

export function mapOpenAIError(error: unknown): {
  code: string;
  status: number;
  message: string;
} {
  if (error instanceof AuthenticationError) {
    return {
      code: "OPENAI_AUTH_ERROR",
      status: 503,
      message: "AI generation service authentication failed.",
    };
  }
  if (error instanceof RateLimitError) {
    return {
      code: "OPENAI_RATE_LIMITED",
      status: 429,
      message: "AI generation service is currently rate-limited. Please retry shortly.",
    };
  }
  if (error instanceof APIConnectionError) {
    return {
      code: "OPENAI_UNAVAILABLE",
      status: 503,
      message: "Unable to reach AI generation service.",
    };
  }
  if (error instanceof APIError) {
    return {
      code: "OPENAI_API_ERROR",
      status: error.status ?? 502,
      message: "AI generation request failed.",
    };
  }

  return {
    code: "GENERATION_FAILED",
    status: 500,
    message: error instanceof Error ? error.message : "AI generation failed.",
  };
}
