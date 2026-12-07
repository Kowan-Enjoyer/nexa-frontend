import { ApiError, requestJson } from "@/lib/api-client";

export interface ShortLink {
  code: string;
  /** The short link to share. */
  short_url: string;
  /** The target, as normalized by the backend. */
  url: string;
}

/** Creates a short link, ending in `alias` if given, otherwise a random code. */
export function createShortLink(
  url: string,
  alias?: string,
): Promise<ShortLink> {
  return requestJson<ShortLink>("/api/links", {
    method: "POST",
    body: alias ? { url, alias } : { url },
  });
}

/** Backend error codes that are about the custom ending, not the URL. */
export function isAliasError(error: ApiError): boolean {
  return error.code === "invalid_alias" || error.code === "alias_taken";
}

/** The message to show for a failed request. */
export function shortenErrorMessage(error: ApiError): string {
  if (error.code === "rate_limited") {
    const seconds = error.retryAfterSeconds;
    return seconds
      ? `Too many links. Try again in ${seconds} s.`
      : "Too many links. Try again in a minute.";
  }
  // Every other backend message is written for the person using the site.
  return error.message;
}
