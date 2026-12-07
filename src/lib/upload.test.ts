import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "./api-client";
import { FILES_FIELD, uploadFiles } from "./upload";

/** A controllable stand-in for XMLHttpRequest. */
class FakeXhr extends EventTarget {
  static last: FakeXhr;
  upload = new EventTarget();
  method = "";
  url = "";
  responseType = "";
  status = 0;
  response: Blob | null = null;
  headers: Record<string, string> = {};
  sent?: FormData;
  aborted = false;

  constructor() {
    super();
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send(body: FormData) {
    this.sent = body;
  }
  abort() {
    this.aborted = true;
    this.dispatchEvent(new Event("abort"));
  }
  getResponseHeader(name: string) {
    return this.headers[name.toLowerCase()] ?? null;
  }

  progress(loaded: number, total: number) {
    const event = new ProgressEvent("progress", {
      lengthComputable: true,
      loaded,
      total,
    });
    this.upload.dispatchEvent(event);
  }
  respond(status: number, body: Blob, headers: Record<string, string> = {}) {
    this.upload.dispatchEvent(new Event("load"));
    this.status = status;
    this.response = body;
    this.headers = headers;
    this.dispatchEvent(new Event("load"));
  }
}

const json = (value: unknown) =>
  new Blob([JSON.stringify(value)], { type: "application/json" });
const files = [
  new File(["b"], "second.pdf", { type: "application/pdf" }),
  new File(["a"], "first.pdf", { type: "application/pdf" }),
];

beforeEach(() => {
  vi.stubGlobal("XMLHttpRequest", FakeXhr);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("uploadFiles", () => {
  it("posts the files in order and resolves with the response blob", async () => {
    const onProgress = vi.fn();
    const onUploaded = vi.fn();
    const result = uploadFiles("/api/pdf/merge", files, {
      onProgress,
      onUploaded,
    });
    const xhr = FakeXhr.last;

    expect(xhr.method).toBe("POST");
    expect(xhr.url).toBe("http://api.test/api/pdf/merge");
    expect(xhr.responseType).toBe("blob");
    expect(
      xhr.sent?.getAll(FILES_FIELD).map((file) => (file as File).name),
    ).toEqual(["second.pdf", "first.pdf"]);

    xhr.progress(25, 100);
    expect(onProgress).toHaveBeenLastCalledWith(0.25);
    const pdf = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    xhr.respond(200, pdf);

    await expect(result).resolves.toBe(pdf);
    expect(onProgress).toHaveBeenLastCalledWith(1);
    expect(onUploaded).toHaveBeenCalledOnce();
  });

  it("turns a JSON error blob into an ApiError", async () => {
    const result = uploadFiles("/api/pdf/merge", files);
    FakeXhr.last.respond(
      413,
      json({
        error: "File 2 (big.pdf) is larger than 20 MB.",
        code: "file_too_large",
      }),
    );
    const error = await result.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 413,
      code: "file_too_large",
      message: "File 2 (big.pdf) is larger than 20 MB.",
    });
  });

  it("keeps Retry-After from a rate-limited upload", async () => {
    const result = uploadFiles("/api/pdf/merge", files);
    FakeXhr.last.respond(
      429,
      json({ error: "Too many requests.", code: "rate_limited" }),
      { "retry-after": "8" },
    );
    await expect(result).rejects.toMatchObject({
      code: "rate_limited",
      retryAfterSeconds: 8,
    });
  });

  it("falls back to a generic message when the error isn't JSON", async () => {
    const result = uploadFiles("/api/pdf/merge", files);
    FakeXhr.last.respond(502, new Blob(["<html>Bad gateway</html>"]));
    await expect(result).rejects.toMatchObject({
      status: 502,
      code: "unknown",
      message: "Something went wrong on our side. Please try again.",
    });
  });

  it("reports network failures", async () => {
    const result = uploadFiles("/api/pdf/merge", files);
    FakeXhr.last.dispatchEvent(new Event("error"));
    await expect(result).rejects.toMatchObject({ code: "network_error" });
  });

  it("aborts when the signal fires, and doesn't start when already aborted", async () => {
    const controller = new AbortController();
    const result = uploadFiles("/api/pdf/merge", files, {
      signal: controller.signal,
    });
    controller.abort();
    await expect(result).rejects.toMatchObject({ name: "AbortError" });
    expect(FakeXhr.last.aborted).toBe(true);

    const before = FakeXhr.last;
    await expect(
      uploadFiles("/api/pdf/merge", files, { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(FakeXhr.last).toBe(before);
  });
});
