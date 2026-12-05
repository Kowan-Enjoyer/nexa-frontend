import { ApiError, requestJson } from "@/lib/api-client";

export interface ShortLink {
  code: string;
  /** The short link to share. */
  short_url: string;
  /** The target, as normalized by the backend. */
  url: string;
}

export function createShortLink(url: string): Promise<ShortLink> {
  return requestJson<ShortLink>("/api/links", {
    method: "POST",
    body: { url },
  });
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
