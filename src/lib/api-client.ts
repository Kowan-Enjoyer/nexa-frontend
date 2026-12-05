import { env } from "@/lib/env";

/**
 * Client for nexa-backend's JSON API. The backend always reports errors as
 * `{ "error": "<message>", "code": "<stable_code>" }`; anything else (proxy
 * error pages, network failures) is normalized into the same `ApiError` shape.
 */

export const NETWORK_ERROR_CODE = "network_error";
export const NETWORK_ERROR_MESSAGE =
  "Can't reach the server. Check your connection and try again.";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Seconds to wait before retrying, from the `Retry-After` header (429s). */
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Reads a `Retry-After` header given in seconds. The HTTP-date form is not
 * used by the backend and is ignored.
 */
export function parseRetryAfter(value: string | null): number | undefined {
  if (value === null || !/^\s*\d+\s*$/.test(value)) return undefined;
  return Number(value);
}

function fallbackMessage(status: number): string {
  if (status === 413) return "That upload is too large.";
  if (status === 429)
    return "Too many requests. Please wait a moment and try again.";
  if (status >= 500)
    return "Something went wrong on our side. Please try again.";
  return `The request failed (status ${status}).`;
}

/**
 * Builds an `ApiError` from a parsed error body. Shared with the upload helper,
 * which receives its error bodies as Blobs.
 */
export function errorFromBody(
  status: number,
  body: unknown,
  retryAfterSeconds?: number,
): ApiError {
  if (typeof body === "object" && body !== null) {
    const { error, code } = body as Record<string, unknown>;
    if (typeof error === "string" && error.trim() !== "") {
      return new ApiError(
        status,
        typeof code === "string" ? code : "unknown",
        error,
        retryAfterSeconds,
      );
    }
  }
  return new ApiError(
    status,
    "unknown",
    fallbackMessage(status),
    retryAfterSeconds,
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Checks the name, not the class: `DOMException` differs between realms. */
function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

export interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Sends a JSON request to the backend. Resolves with the parsed body on 2xx;
 * rejects with `ApiError` otherwise. Aborts are re-thrown unchanged.
 */
export async function requestJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, signal } = options;
  const hasBody = body !== undefined;

  let response: Response;
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      method,
      headers: hasBody ? { "Content-Type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(0, NETWORK_ERROR_CODE, NETWORK_ERROR_MESSAGE);
  }

  const text = await response.text();
  if (!response.ok) {
    throw errorFromBody(
      response.status,
      parseJson(text),
      parseRetryAfter(response.headers.get("Retry-After")),
    );
  }
  return parseJson(text) as T;
}
