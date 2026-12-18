import "server-only";
import { z } from "zod";

const supabaseServerEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required"),
});

const supabaseAdminEnvSchema = supabaseServerEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is required"),
});

const geniffyEnvSchema = z.object({
  GENIFFY_API_KEY: z.string().min(1, "GENIFFY_API_KEY is required"),
});

const openAIEnvSchema = z.object({
  OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),
  OPENAI_MODEL: z.string().trim().min(1).default("gpt-4o-mini"),
});

const fullServerEnvSchema = supabaseAdminEnvSchema.extend({
  GENIFFY_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().optional(),
  YOUTUBE_API_KEY: z.string().optional(),
});

export type SupabaseServerEnv = z.infer<typeof supabaseServerEnvSchema>;
export type SupabaseAdminEnv = z.infer<typeof supabaseAdminEnvSchema>;
export type GeniffyServerEnv = z.infer<typeof geniffyEnvSchema>;
export type OpenAIServerEnv = z.infer<typeof openAIEnvSchema>;
export type ServerEnv = z.infer<typeof fullServerEnvSchema>;

function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
}

export function getSupabaseServerEnv(): SupabaseServerEnv {
  const parsed = supabaseServerEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(`Invalid Supabase environment configuration: ${formatIssues(parsed.error)}`);
  }

  return parsed.data;
}

export function getSupabaseAdminEnv(): SupabaseAdminEnv {
  const parsed = supabaseAdminEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid Supabase admin environment configuration: ${formatIssues(parsed.error)}`
    );
  }

  return parsed.data;
}

export function getGeniffyServerEnv(): GeniffyServerEnv {
  const parsed = geniffyEnvSchema.safeParse({
    GENIFFY_API_KEY: process.env.GENIFFY_API_KEY,
  });

  if (!parsed.success) {
    throw new Error(`Invalid Geniffy configuration: ${formatIssues(parsed.error)}`);
  }

  return parsed.data;
}

export function getOpenAIServerEnv(): OpenAIServerEnv {
  const parsed = openAIEnvSchema.safeParse({
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_MODEL: process.env.OPENAI_MODEL || undefined,
  });

  if (!parsed.success) {
    throw new Error(`Invalid OpenAI configuration: ${formatIssues(parsed.error)}`);
  }

  return parsed.data;
}

export function getServerEnv(): ServerEnv {
  const parsed = fullServerEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    GENIFFY_API_KEY: process.env.GENIFFY_API_KEY || undefined,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || undefined,
    YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY || undefined,
  });

  if (!parsed.success) {
    throw new Error(`Invalid server environment configuration: ${formatIssues(parsed.error)}`);
  }

  return parsed.data;
}
