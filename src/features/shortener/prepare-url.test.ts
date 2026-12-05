import { describe, expect, it } from "vitest";

import { MAX_URL_LENGTH, prepareUrl } from "./prepare-url";

describe("prepareUrl", () => {
  it("keeps http and https URLs as typed, minus surrounding spaces", () => {
    expect(prepareUrl("  https://example.com/a?b=1 ")).toEqual({
      ok: true,
      url: "https://example.com/a?b=1",
    });
    expect(prepareUrl("HTTP://Example.com")).toEqual({
      ok: true,
      url: "HTTP://Example.com",
    });
  });

  it("adds https:// when the scheme is missing", () => {
    for (const [input, url] of [
      ["example.com", "https://example.com"],
      ["www.example.com/page", "https://www.example.com/page"],
      ["example.com:8080/x", "https://example.com:8080/x"],
      ["localhost:3000", "https://localhost:3000"],
    ]) {
      expect(prepareUrl(input)).toEqual({ ok: true, url });
    }
  });

  it("rejects other schemes instead of prefixing them", () => {
    for (const input of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "data:text/html,hi",
      "ftp://example.com",
      "mailto:someone@example.com",
      "file:///etc/passwd",
    ]) {
      const result = prepareUrl(input);
      expect(result.ok, input).toBe(false);
      expect(!result.ok && result.message).toMatch(/only http/i);
    }
  });

  it("rejects empty, malformed and overlong input", () => {
    expect(prepareUrl("   ")).toMatchObject({
      ok: false,
      message: /enter a url/i,
    });
    expect(prepareUrl("https://")).toMatchObject({
      ok: false,
      message: /valid url/i,
    });
    expect(prepareUrl("exa mple.com")).toMatchObject({
      ok: false,
      message: /valid url/i,
    });
    const long = `https://example.com/${"a".repeat(MAX_URL_LENGTH)}`;
    expect(prepareUrl(long)).toMatchObject({ ok: false, message: /too long/i });
  });
});
