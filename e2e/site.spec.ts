import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/shorten",
  "/image-to-pdf",
  "/merge-pdf",
  "/privacy",
  "/this-page-does-not-exist",
];

/** WCAG 2.1 A and AA rules that axe can check automatically. */
async function accessibilityViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  // Guard against a silently empty run.
  expect(results.passes.length).toBeGreaterThan(10);
  return results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target).join(", ")})`,
  );
}

for (const path of PAGES) {
  test(`${path} has no automatically detectable accessibility problems`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await accessibilityViolations(page)).toEqual([]);
  });
}

test("a file tool with files listed has no accessibility problems", async ({
  page,
}) => {
  await page.goto("/merge-pdf");
  const pdf = Buffer.from("%PDF-1.7\n%mock\n%%EOF\n");
  await page.getByTestId("file-input").setInputFiles([
    { name: "slides.pdf", mimeType: "application/pdf", buffer: pdf },
    { name: "handout.pdf", mimeType: "application/pdf", buffer: pdf },
  ]);
  await expect(
    page.getByRole("list", { name: "Files, in order" }).getByRole("listitem"),
  ).toHaveCount(2);
  expect(await accessibilityViolations(page)).toEqual([]);
});

test("pages are served with security headers", async ({ page }) => {
  const response = await page.goto("/");
  const headers = response!.headers();
  const csp = headers["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("connect-src 'self' http://localhost:8080");
  expect(csp).toContain("img-src 'self' blob: data:");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});

test("the footer links to privacy & terms with an abuse report link", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Privacy & terms" })
    .click();
  await expect(page).toHaveURL("/privacy");
  await expect(page).toHaveTitle("Privacy & terms | NEXA");
  await expect(
    page.getByRole("link", { name: "Open a report on GitHub" }),
  ).toHaveAttribute(
    "href",
    /^https:\/\/github\.com\/Kowan-Enjoyer\/nexa-frontend\/issues\/new/,
  );
});

test("search engines get a sitemap, robots.txt and a preview image", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of [
    "",
    "/shorten",
    "/image-to-pdf",
    "/merge-pdf",
    "/privacy",
  ]) {
    expect(sitemap).toContain(`<loc>http://localhost:3000${path}</loc>`);
  }
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: http://localhost:3000/sitemap.xml");

  const image = await request.get("/opengraph-image");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
});
