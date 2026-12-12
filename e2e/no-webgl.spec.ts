import { expect, test } from "@playwright/test";

// A browser with WebGL turned off. Launch options replace the project's, so the custom Chrome
// path (see playwright.config.ts) is passed along again.
test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args: ["--disable-webgl", "--disable-3d-apis"],
  },
});

test("game pages explain that the globe can't be shown", async ({ page }) => {
  await page.goto("/play/find");
  await expect(
    page.getByRole("alert").getByRole("heading", { name: /globe can’t be shown/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to the modes" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("home page still works, just without the background globe", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^Find/ })).toBeVisible();
  await expect(page.getByText(/globe can’t be shown/)).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
});
