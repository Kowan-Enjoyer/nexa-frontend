import { describe, expect, it } from "vitest";

import { MAX_ALIAS_LENGTH, prepareAlias } from "./prepare-alias";

describe("prepareAlias", () => {
  it("treats a blank ending as no ending", () => {
    expect(prepareAlias("")).toEqual({ ok: true });
    expect(prepareAlias("   ")).toEqual({ ok: true });
  });

  it("trims and keeps valid endings as typed", () => {
    expect(prepareAlias("  Summer-Sale_2027 ")).toEqual({
      ok: true,
      alias: "Summer-Sale_2027",
    });
    expect(prepareAlias("abc")).toEqual({ ok: true, alias: "abc" });
    const longest = "a".repeat(MAX_ALIAS_LENGTH);
    expect(prepareAlias(longest)).toEqual({ ok: true, alias: longest });
  });

  it.each([
    ["ab", /at least 3/],
    ["a".repeat(MAX_ALIAS_LENGTH + 1), /at most 32/],
    ["my link", /letters, numbers/],
    ["a/b/c", /letters, numbers/],
    ["café", /letters, numbers/],
    ["-abc", /start and end/],
    ["abc_", /start and end/],
  ])("rejects %j", (input, message) => {
    const result = prepareAlias(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(message);
  });
});
