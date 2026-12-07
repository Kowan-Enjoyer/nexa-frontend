import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ApiError,
  NETWORK_ERROR_CODE,
  NETWORK_ERROR_MESSAGE,
  errorFromBody,
  parseRetryAfter,
  requestJson,
} from "@/lib/api-client";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Stubs `fetch` to resolve with a Response, or to reject with `{ throws }`. */
function stubFetch(outcome: Response | { throws: unknown }) {
  const fetchMock = vi.fn(async () => {
    if ("throws" in outcome) throw outcome.throws;
    return outcome;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("errorFromBody", () => {
  it("uses the backend's message and code", () => {
    const error = errorFromBody(400, {
      error: "Invalid URL.",
      code: "invalid_url",
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "invalid_url",
      message: "Invalid URL.",
    });
  });

  it("falls back to a status-based message for unexpected bodies", () => {
    expect(errorFromBody(429, "<html>").message).toMatch(/too many requests/i);
    expect(errorFromBody(502, undefined).message).toMatch(/on our side/i);
    expect(errorFromBody(413, {}).message).toMatch(/too large/i);
    expect(errorFromBody(418, { error: "" }).code).toBe("unknown");
  });
});

describe("parseRetryAfter", () => {
  it("reads whole seconds and ignores anything else", () => {
    expect(parseRetryAfter("7")).toBe(7);
    expect(parseRetryAfter(" 0 ")).toBe(0);
    expect(parseRetryAfter(null)).toBeUndefined();
    expect(parseRetryAfter("")).toBeUndefined();
    expect(parseRetryAfter("1.5")).toBeUndefined();
    expect(parseRetryAfter("Wed, 21 Oct 2026 07:28:00 GMT")).toBeUndefined();
  });
});

describe("requestJson", () => {
  it("prefixes the API URL and sends JSON bodies", async () => {
    const fetchMock = stubFetch(
      new Response(JSON.stringify({ ok: true }), { status: 201 }),
    );

    const data = await requestJson<{ ok: boolean }>("/api/links", {
      method: "POST",
      body: { url: "https://example.com" },
    });

    expect(data).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/api/links",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com" }),
      }),
    );
  });

  it("rejects with the backend's error on non-2xx responses", async () => {
    stubFetch(
      new Response(
        JSON.stringify({ error: "Slow down.", code: "rate_limited" }),
        {
          status: 429,
        },
      ),
    );

    await expect(requestJson("/api/links")).rejects.toMatchObject({
      status: 429,
      code: "rate_limited",
      message: "Slow down.",
      retryAfterSeconds: undefined,
    });
  });

  it("passes Retry-After on to the error", async () => {
    stubFetch(
      new Response(
        JSON.stringify({ error: "Slow down.", code: "rate_limited" }),
        { status: 429, headers: { "Retry-After": "5" } },
      ),
    );

    await expect(requestJson("/api/links")).rejects.toMatchObject({
      code: "rate_limited",
      retryAfterSeconds: 5,
    });
  });

  it("turns network failures into a friendly ApiError", async () => {
    stubFetch({ throws: new TypeError("Failed to fetch") });

    await expect(requestJson("/health")).rejects.toMatchObject({
      status: 0,
      code: NETWORK_ERROR_CODE,
      message: NETWORK_ERROR_MESSAGE,
    });
  });

  it("re-throws aborts unchanged", async () => {
    const abort = new DOMException("The operation was aborted.", "AbortError");
    stubFetch({ throws: abort });

    await expect(requestJson("/health")).rejects.toBe(abort);
  });
});
