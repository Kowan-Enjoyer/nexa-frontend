import { type Page, expect, test } from "@playwright/test";

/**
 * The backend is mocked in the browser; the real conversion is covered by the
 * backend's tests and checked by hand against a running backend.
 */

const API = "http://localhost:8080";
const CORS = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-expose-headers": "content-disposition, retry-after",
};
const PDF = Buffer.from("%PDF-1.7\n%mock\n%%EOF\n");

/** A tiny valid PNG (1 × 1, red), so previews really render. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "base64",
);
const image = (name: string) => ({ name, mimeType: "image/png", buffer: PNG });

/** Answers the conversion with a PDF and records the uploaded file names. */
async function mockConvert(page: Page) {
  const uploads: string[][] = [];
  await page.route(`${API}/api/pdf/from-images`, async (route) => {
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
        "content-disposition": 'attachment; filename="nexa-images.pdf"',
      },
      body: PDF,
    });
  });
  return uploads;
}

test("home page links to Image to PDF", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: /Image to PDF/ })
    .click();
  await expect(page).toHaveURL("/image-to-pdf");
  await expect(page).toHaveTitle("Image to PDF | NEXA");
});

test("converts images in the chosen order and downloads the PDF", async ({
  page,
}) => {
  const uploads = await mockConvert(page);
  await page.goto("/image-to-pdf");
  const main = page.getByRole("main");

  await page
    .getByTestId("file-input")
    .setInputFiles([
      image("first.png"),
      image("second.png"),
      image("third.png"),
    ]);
  const list = main.getByRole("list", { name: "Files, in order" });
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(list.locator("img").first()).toHaveAttribute("src", /^blob:/);

  await main.getByRole("button", { name: "Move third.png up" }).click();
  await main.getByRole("button", { name: "Move third.png up" }).click();
  await main.getByRole("button", { name: "Convert to PDF" }).click();

  const link = main.getByRole("link", { name: "Download" });
  await expect(link).toBeVisible();
  expect(uploads).toEqual([["third.png", "first.png", "second.png"]]);

  const downloadPromise = page.waitForEvent("download");
  await link.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("nexa-images.pdf");
  const path = await download.path();
  expect(path).toBeTruthy();

  await main.getByRole("button", { name: "Start over" }).click();
  await expect(
    main.getByRole("button", { name: "Choose files" }),
  ).toBeVisible();
});

test("explains files it can't use before uploading", async ({ page }) => {
  const uploads = await mockConvert(page);
  await page.goto("/image-to-pdf");
  const main = page.getByRole("main");

  await page
    .getByTestId("file-input")
    .setInputFiles([
      image("ok.png"),
      { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") },
    ]);
  await expect(main.getByRole("alert")).toContainText(
    "notes.txt isn't a JPG or PNG image.",
  );
  await expect(
    main.getByRole("list", { name: "Files, in order" }).getByRole("listitem"),
  ).toHaveCount(1);
  expect(uploads).toEqual([]);
});

test("shows the server's message when an image is refused", async ({
  page,
}) => {
  await page.route(`${API}/api/pdf/from-images`, (route) =>
    route.fulfill({
      status: 422,
      headers: CORS,
      contentType: "application/json",
      body: JSON.stringify({
        error:
          "File 1 (bomb.png) is 20000 × 20000 pixels, which is more than the 50 megapixel limit.",
        code: "image_too_large",
      }),
    }),
  );
  await page.goto("/image-to-pdf");
  const main = page.getByRole("main");
  await page.getByTestId("file-input").setInputFiles([image("bomb.png")]);
  await main.getByRole("button", { name: "Convert to PDF" }).click();

  await expect(main.getByRole("alert")).toContainText("50 megapixel limit");
  await expect(main.getByRole("button", { name: "Try again" })).toBeVisible();
});
