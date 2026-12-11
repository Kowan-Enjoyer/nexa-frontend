import { type Page, expect, test } from "@playwright/test";

/**
 * The backend is mocked in the browser; the real merge is covered by the
 * backend's tests and checked by hand against a running backend.
 */

const API = "http://localhost:8080";
const CORS = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-expose-headers": "content-disposition, retry-after",
};
const PDF = Buffer.from("%PDF-1.7\n%mock\n%%EOF\n");
const pdf = (name: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: PDF,
});

/** Answers the merge with a PDF and records the uploaded file names. */
async function mockMerge(page: Page) {
  const uploads: string[][] = [];
  await page.route(`${API}/api/pdf/merge`, async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    const body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    uploads.push([...body.matchAll(/filename="([^"]+)"/g)].map((m) => m[1]));
    await route.fulfill({
      status: 200,
      headers: {
        ...CORS,
        "content-type": "application/pdf",
        "content-disposition": 'attachment; filename="nexa-merged.pdf"',
      },
      body: PDF,
    });
  });
  return uploads;
}

test("home page links to Merge PDF", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: /Merge PDF/ })
    .click();
  await expect(page).toHaveURL("/merge-pdf");
  await expect(page).toHaveTitle("Merge PDF | NEXA");
});

test("merges PDFs in the chosen order and downloads the result", async ({
  page,
}) => {
  const uploads = await mockMerge(page);
  await page.goto("/merge-pdf");
  const main = page.getByRole("main");

  await page
    .getByTestId("file-input")
    .setInputFiles([pdf("chapter-1.pdf"), pdf("chapter-2.pdf")]);
  const list = main.getByRole("list", { name: "Files, in order" });
  await expect(list.getByRole("listitem")).toHaveCount(2);
  // PDFs show an icon, not a thumbnail.
  await expect(list.locator("img")).toHaveCount(0);

  await main.getByRole("button", { name: "Move chapter-2.pdf up" }).click();
  await main.getByRole("button", { name: "Merge PDFs" }).click();

  const link = main.getByRole("link", { name: "Download" });
  await expect(link).toBeVisible();
  expect(uploads).toEqual([["chapter-2.pdf", "chapter-1.pdf"]]);

  const downloadPromise = page.waitForEvent("download");
  await link.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("nexa-merged.pdf");
  expect(await download.path()).toBeTruthy();
});

test("needs at least two PDFs and refuses other files", async ({ page }) => {
  const uploads = await mockMerge(page);
  await page.goto("/merge-pdf");
  const main = page.getByRole("main");

  await page
    .getByTestId("file-input")
    .setInputFiles([
      pdf("only.pdf"),
      { name: "photo.png", mimeType: "image/png", buffer: Buffer.from("x") },
    ]);
  await expect(main.getByRole("alert")).toContainText("photo.png isn't a PDF.");
  await expect(
    main.getByText("Add at least 2 files to continue."),
  ).toBeVisible();
  await expect(main.getByRole("button", { name: "Merge PDFs" })).toBeDisabled();
  expect(uploads).toEqual([]);
});

test("shows the server's message when a PDF is locked", async ({ page }) => {
  await page.route(`${API}/api/pdf/merge`, (route) =>
    route.fulfill({
      status: 422,
      headers: CORS,
      contentType: "application/json",
      body: JSON.stringify({
        error:
          "File 2 (statement.pdf) is protected with a password. Remove the password and try again.",
        code: "pdf_encrypted",
      }),
    }),
  );
  await page.goto("/merge-pdf");
  const main = page.getByRole("main");
  await page
    .getByTestId("file-input")
    .setInputFiles([pdf("letter.pdf"), pdf("statement.pdf")]);
  await main.getByRole("button", { name: "Merge PDFs" }).click();

  await expect(main.getByRole("alert")).toContainText(
    "File 2 (statement.pdf) is protected with a password.",
  );
  await expect(main.getByRole("button", { name: "Try again" })).toBeVisible();
});
