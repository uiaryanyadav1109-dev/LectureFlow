import "server-only";
import {
  APIConnectionError,
  AuthenticationError,
  BadRequestError,
  Geniffy,
  GeniffyError,
  InternalServerError,
  NotFoundError,
  RateLimitError,
  UsageLimitError,
} from "geniffy";
import { getGeniffyServerEnv } from "@/lib/env";
import {
  GENIFFY_MAX_RETRIES,
  GENIFFY_TIMEOUT_MS,
  spaceIdForUser,
} from "@/lib/geniffy/config";

let cachedClient: Geniffy | null = null;
let cachedKeyHash: string | null = null;

export function isGeniffyConfigured(): boolean {
  return Boolean(process.env.GENIFFY_API_KEY && process.env.GENIFFY_API_KEY.trim().length > 0);
}

/**
 * Returns a server-only Geniffy SDK client.
 * Never logs or exposes GENIFFY_API_KEY.
 */
export function getGeniffyClient(): Geniffy {
  const { GENIFFY_API_KEY } = getGeniffyServerEnv();

  if (!cachedClient || cachedKeyHash !== GENIFFY_API_KEY) {
    cachedClient = new Geniffy({
      apiKey: GENIFFY_API_KEY,
      timeout: GENIFFY_TIMEOUT_MS,
      maxRetries: GENIFFY_MAX_RETRIES,
    });
    cachedKeyHash = GENIFFY_API_KEY;
  }

  return cachedClient;
}

/**
 * Returns a Geniffy client bound strictly to the authenticated user's isolated space.
 */
export function getUserMemorySpace(userId: string): Geniffy {
  const client = getGeniffyClient();
  return client.space(spaceIdForUser(userId));
}

export interface SafeGeniffyError {
  code: string;
  status: number;
  message: string;
  retryable: boolean;
}

export function mapGeniffyError(error: unknown): SafeGeniffyError {
  if (error instanceof AuthenticationError) {
    return {
      code: "GENIFFY_AUTH_ERROR",
      status: 503,
      message: "Memory service authentication failed.",
      retryable: false,
    };
  }
  if (error instanceof RateLimitError) {
    return {
      code: "GENIFFY_RATE_LIMITED",
      status: 429,
      message: "Memory service is temporarily rate-limited. Please retry shortly.",
      retryable: true,
    };
  }
  if (error instanceof UsageLimitError) {
    return {
      code: "GENIFFY_USAGE_LIMIT",
      status: 503,
      message: "Memory service learning allowance reached for this period.",
      retryable: false,
    };
  }
  if (error instanceof NotFoundError) {
    return {
      code: "GENIFFY_NOT_FOUND",
      status: 404,
      message: "Requested memory item was not found.",
      retryable: false,
    };
  }
  if (error instanceof BadRequestError) {
    return {
      code: "GENIFFY_BAD_REQUEST",
      status: 400,
      message: "Invalid memory request parameters.",
      retryable: false,
    };
  }
  if (error instanceof APIConnectionError || error instanceof InternalServerError) {
    return {
      code: "GENIFFY_UNAVAILABLE",
      status: 503,
      message: "Memory service is temporarily unavailable.",
      retryable: true,
    };
  }
  if (error instanceof GeniffyError) {
    return {
      code: error.code ?? "GENIFFY_ERROR",
      status: error.status ?? 502,
      message: "Unable to complete memory operation.",
      retryable: false,
    };
  }

  return {
    code: "MEMORY_INTERNAL_ERROR",
    status: 500,
    message: "Unexpected error while accessing memory service.",
    retryable: false,
  };
}
