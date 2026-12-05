/**
 * Client-side checks before a URL is sent to the backend. The backend is the
 * authority and applies stricter rules (no private addresses, no credentials);
 * these checks only catch obvious mistakes without a round trip.
 */

export const MAX_URL_LENGTH = 2048;

export type PreparedUrl =
  { ok: true; url: string } | { ok: false; message: string };

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Whether the input starts with a scheme such as `https:` or `javascript:`.
 * `example.com:8080` and `localhost:3000` look similar but end in a port.
 */
function hasScheme(input: string): boolean {
  const match = SCHEME.exec(input);
  return match !== null && !/^\d/.test(input.slice(match[0].length));
}

/** Trims the input, adds `https://` when no scheme is given, and validates it. */
export function prepareUrl(input: string): PreparedUrl {
  const trimmed = input.trim();
  if (trimmed === "") {
    return { ok: false, message: "Enter a URL to shorten." };
  }

  const url = hasScheme(trimmed) ? trimmed : `https://${trimmed}`;
  if (url.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      message: "That URL is too long. The limit is 2048 characters.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return {
      ok: false,
      message:
        "That doesn't look like a valid URL. Use an address such as example.com/page.",
    };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      message: "Only http:// and https:// links can be shortened.",
    };
  }
  return { ok: true, url };
}
