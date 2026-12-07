/**
 * Client-side checks for an optional custom ending, mirroring the backend's
 * rules. Reserved words and taken endings are only known to the backend.
 */

export const MIN_ALIAS_LENGTH = 3;
export const MAX_ALIAS_LENGTH = 32;

export type PreparedAlias =
  { ok: true; alias?: string } | { ok: false; message: string };

const ALLOWED = /^[A-Za-z0-9_-]*$/;
const EDGES = /^[A-Za-z0-9](?:.*[A-Za-z0-9])?$/;

const CHARACTERS_MESSAGE =
  "Custom endings can use letters, numbers, hyphens and underscores, and must start and end with a letter or number.";

/** Trims the input. Blank means "no custom ending". */
export function prepareAlias(input: string): PreparedAlias {
  const alias = input.trim();
  if (alias === "") return { ok: true };
  if (!ALLOWED.test(alias)) return { ok: false, message: CHARACTERS_MESSAGE };
  if (alias.length < MIN_ALIAS_LENGTH) {
    return { ok: false, message: "Custom endings need at least 3 characters." };
  }
  if (alias.length > MAX_ALIAS_LENGTH) {
    return {
      ok: false,
      message: "Custom endings can be at most 32 characters.",
    };
  }
  if (!EDGES.test(alias)) return { ok: false, message: CHARACTERS_MESSAGE };
  return { ok: true, alias };
}
