import { expect, test } from "@playwright/test";

test("home page shows the tool list", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/NEXA/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Small online tools, one place.",
    }),
  ).toBeVisible();
  for (const name of ["URL Shortener", "Image to PDF", "Merge PDF"]) {
    await expect(
      page.getByRole("heading", { level: 2, name, exact: true }),
    ).toBeVisible();
  }
});

test("unknown pages show the not-found page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to all tools" }).click();
  await expect(page).toHaveURL("/");
});
