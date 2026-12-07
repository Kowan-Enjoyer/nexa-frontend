/**
 * Public configuration. Each value must be read as a literal
 * `process.env.NEXT_PUBLIC_*` expression: Next.js only inlines those at build
 * time, never dynamic lookups like `process.env[name]`.
 */

function required(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local and set it.`,
    );
  }
  return trimmed.replace(/\/+$/, "");
}

const apiUrl = required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL);

export const env = {
  /** Base URL of nexa-backend, without a trailing slash. */
  apiUrl,
  /**
   * Base URL of short links, without a trailing slash. Optional: short links
   * are served by the backend, so this defaults to the API URL. Set it only
   * when a separate short domain points at the backend.
   */
  shortLinkUrl: process.env.NEXT_PUBLIC_SHORT_LINK_URL?.trim()
    ? required(
        "NEXT_PUBLIC_SHORT_LINK_URL",
        process.env.NEXT_PUBLIC_SHORT_LINK_URL,
      )
    : apiUrl,
  /** Public URL of this site, without a trailing slash. */
  siteUrl: required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL),
} as const;
