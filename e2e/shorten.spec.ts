import { type Page, type Route, expect, test } from "@playwright/test";

/**
 * These tests mock the backend in the browser, so they check the page's
 * behaviour without a running API. The real round trip (create, open the short
 * link, land on the target) is checked by hand against a local backend.
 */

const API = "http://localhost:8080";
const CORS = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-allow-methods": "GET, POST",
  "access-control-allow-headers": "content-type",
  "access-control-expose-headers": "content-disposition, retry-after",
};

type Reply = {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
};

/** Answers POST /api/links (and its CORS preflight) with `reply`. */
async function mockCreateLink(
  page: Page,
  reply: (url: string, alias?: string) => Reply,
) {
  const calls: { url: string; alias?: string }[] = [];
  await page.route(`${API}/api/links`, async (route: Route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    const { url, alias } = request.postDataJSON() as {
      url: string;
      alias?: string;
    };
    calls.push(alias ? { url, alias } : { url });
    const { status, body, headers } = reply(url, alias);
    await route.fulfill({
      status,
      headers: { ...CORS, ...headers },
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
  return calls;
}

test("home page links to the shortener", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: /URL Shortener/ })
    .click();
  await expect(page).toHaveURL("/shorten");
  await expect(page).toHaveTitle("URL Shortener | NEXA");
  await expect(
    page.getByRole("heading", { level: 1, name: "Shorten a link" }),
  ).toBeVisible();
});

test("shortens a URL typed without a scheme", async ({ page }) => {
  const calls = await mockCreateLink(page, (url) => ({
    status: 201,
    body: { code: "aB3xK9q", short_url: `${API}/aB3xK9q`, url: `${url}/` },
  }));
  await page.goto("/shorten");

  await page.getByLabel("Long URL").fill("example.com");
  await page.getByRole("button", { name: "Shorten" }).click();

  await expect(page.getByRole("textbox", { name: "Short link" })).toHaveValue(
    `${API}/aB3xK9q`,
  );
  expect(calls).toEqual([{ url: "https://example.com" }]);

  await page.getByRole("button", { name: "Shorten another" }).click();
  await expect(page.getByLabel("Long URL")).toHaveValue("");
  await expect(page.getByLabel("Long URL")).toBeFocused();
});

test("uses a custom ending, and explains when it is taken", async ({
  page,
}) => {
  const taken = new Set(["launch"]);
  const calls = await mockCreateLink(page, (url, alias) =>
    alias && taken.has(alias)
      ? {
          status: 409,
          body: {
            error: "That ending is already taken. Please choose another one.",
            code: "alias_taken",
          },
        }
      : {
          status: 201,
          body: { code: alias, short_url: `${API}/${alias}`, url: `${url}/` },
        },
  );
  await page.goto("/shorten");
  const main = page.getByRole("main");
  const ending = main.getByRole("textbox", { name: /custom ending/i });

  await expect(main.getByText("localhost:8080/")).toBeVisible();
  await main.getByLabel("Long URL").fill("example.com");
  await ending.fill("launch");
  await main.getByRole("button", { name: "Shorten" }).click();

  await expect(main.getByRole("alert")).toContainText("already taken");
  await expect(ending).toBeFocused();
  await expect(ending).toHaveAttribute("aria-invalid", "true");

  await ending.fill("launch-2027");
  await main.getByRole("button", { name: "Shorten" }).click();
  await expect(main.getByRole("textbox", { name: "Short link" })).toHaveValue(
    `${API}/launch-2027`,
  );
  expect(calls).toEqual([
    { url: "https://example.com", alias: "launch" },
    { url: "https://example.com", alias: "launch-2027" },
  ]);
});

test("rejects javascript: URLs before calling the backend", async ({
  page,
}) => {
  const calls = await mockCreateLink(page, () => ({ status: 500, body: {} }));
  await page.goto("/shorten");

  await page.getByLabel("Long URL").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Shorten" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Only http",
  );
  expect(calls).toEqual([]);
});

test("explains how long to wait when rate-limited", async ({ page }) => {
  await mockCreateLink(page, () => ({
    status: 429,
    headers: { "retry-after": "6" },
    body: { error: "Too many requests.", code: "rate_limited" },
  }));
  await page.goto("/shorten");

  await page.getByLabel("Long URL").fill("https://example.com");
  await page.getByRole("button", { name: "Shorten" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Too many links. Try again in 6 s.",
  );
});

test("shows a friendly message when the server is unreachable", async ({
  page,
}) => {
  await page.route(`${API}/api/links`, (route) => route.abort("failed"));
  await page.goto("/shorten");

  await page.getByLabel("Long URL").fill("https://example.com");
  await page.getByRole("button", { name: "Shorten" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Can't reach the server",
  );
});
