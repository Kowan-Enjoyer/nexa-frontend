import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests against a running backend (`NEXT_PUBLIC_API_URL`, by default
 * http://localhost:8080) with its database. CI starts both; locally, run the
 * backend yourself, then `pnpm build && pnpm e2e:real`.
 */
const PORT = 3000;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e-real",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm start --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
