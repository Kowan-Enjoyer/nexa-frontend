import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
// Read at build time, like the rest of the NEXT_PUBLIC_* values.
const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost")
  .origin;
const siteIsHttps = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith(
  "https://",
);

/**
 * Content Security Policy without nonces (Next.js docs, "Without Nonces"):
 * nonces force every page to render dynamically and don't work with partial
 * prerendering. Inline scripts stay allowed (Next.js and next-themes need
 * them); everything else is limited to this site, except API calls (the
 * backend's origin) and `blob:` images (upload previews).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(siteIsHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  // Only once the site is served over HTTPS; no subdomains, no preload list.
  ...(siteIsHttps
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
    : []),
];

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone for the Docker image.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
