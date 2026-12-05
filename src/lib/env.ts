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

export const env = {
  /** Base URL of nexa-backend, without a trailing slash. */
  apiUrl: required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  /** Public URL of this site, without a trailing slash. */
  siteUrl: required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL),
} as const;
