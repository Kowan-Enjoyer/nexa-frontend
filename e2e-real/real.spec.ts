import { readFileSync } from "node:fs";

import { type Download, type Page, expect, test } from "@playwright/test";

import { makePdf } from "./pdf";

/**
 * The website against a real backend and database, no mocks: checks that
 * both sides agree on requests, responses and error messages. CI starts the
 * backend's latest `dev` image (see .github/workflows/ci.yml).
 */

const API = "http://localhost:8080";

/** A tiny valid PNG (1 × 1, red). */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "base64",
);

const unique = () => Math.random().toString(36).slice(2, 10);

async function downloadedBytes(page: Page): Promise<Buffer> {
  const main = page.getByRole("main");
  const link = main.getByRole("link", { name: "Download" });
  await expect(link).toBeVisible({ timeout: 30_000 });
  const downloadPromise: Promise<Download> = page.waitForEvent("download");
  await link.click();
  const path = await (await downloadPromise).path();
  return readFileSync(path);
}

test("a short link is created and redirects to its target", async ({
  page,
  request,
}) => {
  const target = `example.com/nexa-e2e-${unique()}`;
  await page.goto("/shorten");
  const main = page.getByRole("main");

  await main.getByLabel("Long URL").fill(target);
  await main.getByRole("button", { name: "Shorten" }).click();

  const shortLink = main.getByRole("textbox", { name: "Short link" });
  await expect(shortLink).toHaveValue(new RegExp(`^${API}/[A-Za-z0-9]{7}$`));
  const response = await request.get(await shortLink.inputValue(), {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  expect(response.headers()["location"]).toBe(`https://${target}`);
});

test("a custom ending works once and is then taken", async ({ page }) => {
  const ending = `e2e-${unique()}`;
  await page.goto("/shorten");
  const main = page.getByRole("main");
  const endingField = main.getByRole("textbox", { name: /custom ending/i });

  await main.getByLabel("Long URL").fill("example.com/first");
  await endingField.fill(ending);
  await main.getByRole("button", { name: "Shorten" }).click();
  await expect(main.getByRole("textbox", { name: "Short link" })).toHaveValue(
    `${API}/${ending}`,
  );

  await main.getByRole("button", { name: "Shorten another" }).click();
  await main.getByLabel("Long URL").fill("example.com/second");
  await endingField.fill(ending);
  await main.getByRole("button", { name: "Shorten" }).click();
  await expect(main.getByRole("alert")).toContainText("already taken");
});

test("images are converted into a real PDF", async ({ page }) => {
  await page.goto("/image-to-pdf");
  await page.getByTestId("file-input").setInputFiles([
    { name: "one.png", mimeType: "image/png", buffer: PNG },
    { name: "two.png", mimeType: "image/png", buffer: PNG },
  ]);
  await page
    .getByRole("main")
    .getByRole("button", { name: "Convert to PDF" })
    .click();

  const pdf = await downloadedBytes(page);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.toString("latin1")).toMatch(/\/Count 2\b/);
});

test("PDFs are merged into one real PDF", async ({ page }) => {
  await page.goto("/merge-pdf");
  await page.getByTestId("file-input").setInputFiles([
    {
      name: "slides.pdf",
      mimeType: "application/pdf",
      buffer: makePdf(["Slide 1"]),
    },
    {
      name: "handout.pdf",
      mimeType: "application/pdf",
      buffer: makePdf(["Handout 1", "Handout 2"]),
    },
  ]);
  await page
    .getByRole("main")
    .getByRole("button", { name: "Merge PDFs" })
    .click();

  const pdf = await downloadedBytes(page);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.toString("latin1")).toMatch(/\/Count 3\b/);
});

test("the backend's error message reaches the page", async ({ page }) => {
  await page.goto("/merge-pdf");
  await page.getByTestId("file-input").setInputFiles([
    {
      name: "slides.pdf",
      mimeType: "application/pdf",
      buffer: makePdf(["Slide 1"]),
    },
    {
      name: "broken.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7\nnot really a PDF\n"),
    },
  ]);
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Merge PDFs" }).click();

  await expect(main.getByRole("alert")).toContainText(
    "File 2 (broken.pdf) couldn't be read.",
  );
});
