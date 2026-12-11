import { expect, test, type Page } from "@playwright/test";

const G7 = ["Canada", "France", "Germany", "Italy", "Japan", "United Kingdom", "United States"];

async function start(page: Page, query: string) {
  await page.goto(`/play/all?${query}`);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByTestId("clock")).toBeVisible();
}

const box = (page: Page) => page.getByRole("textbox", { name: "Country name" });
const progress = (page: Page) => page.getByTestId("progress");

test("fixes which places count and hides the rounds setting", async ({ page }) => {
  await page.goto("/play/all");
  await expect(page.getByRole("heading", { name: "Name them all" })).toBeVisible();
  // UN members + observers + partially recognised states.
  await expect(page.getByText("198 countries to name")).toBeVisible();
  await expect(page.getByText("Which places count")).toHaveCount(0);
  await expect(page.getByText("Rounds", { exact: true })).toHaveCount(0);
});

test("accepts names as they're typed and stops the clock when all are named", async ({ page }) => {
  await start(page, "pools=group:g7");
  await expect(progress(page)).toHaveText("0 / 7 named");

  // No Enter needed: each name is accepted as soon as it's complete, and the box clears.
  await box(page).pressSequentially("canada");
  await expect(progress(page)).toHaveText("1 / 7 named");
  await expect(box(page)).toHaveValue("");
  await expect(page.getByTestId("feedback")).toHaveText("✓ Canada");

  for (const name of G7.slice(1)) await box(page).pressSequentially(name);

  await expect(page.getByRole("heading", { name: "All named!" })).toBeVisible();
  await expect(page.getByTestId("final-count")).toHaveText("7 of 7 countries named");
  await expect(page.getByTestId("final-time")).toHaveText(/^\d+:\d{2}\.\d$/);
  await expect(page.getByRole("region", { name: "Missed" })).toHaveCount(0);
});

test("territories count for nothing on their own", async ({ page }) => {
  await start(page, "pools=group:nato");
  await box(page).fill("Greenland");
  await box(page).press("Enter");
  await expect(page.getByTestId("feedback")).toHaveText("Greenland doesn't count on its own.");
  await expect(progress(page)).toHaveText("0 / 32 named");

  await box(page).pressSequentially("Denmark");
  await expect(progress(page)).toHaveText("1 / 32 named");
});

test("waits when a name is the start of another, until Enter", async ({ page }) => {
  await start(page, "pools=continent:africa");
  await box(page).pressSequentially("Niger");
  // "Niger" is the start of "Nigeria", so it isn't accepted yet.
  await expect(box(page)).toHaveValue("Niger");
  await expect(progress(page)).toHaveText(/^0 \//);
  await box(page).press("Enter");
  await expect(progress(page)).toHaveText(/^1 \//);
  // Now Nigeria can be typed in full.
  await box(page).pressSequentially("Nigeria");
  await expect(progress(page)).toHaveText(/^2 \//);
});

test("explains answers that don't count", async ({ page }) => {
  await start(page, "pools=group:g7");
  await box(page).fill("Spain");
  await box(page).press("Enter");
  await expect(page.getByTestId("feedback")).toHaveText("Spain isn't in this quiz.");
  await box(page).fill("Atlantis");
  await box(page).press("Enter");
  await expect(page.getByTestId("feedback")).toContainText("isn't a country we know");
  // Unrecognised text stays in the box so a typo can be fixed.
  await expect(box(page)).toHaveValue("Atlantis");
  await box(page).fill("");
  await box(page).pressSequentially("Japan");
  await box(page).pressSequentially("Japan");
  await expect(page.getByTestId("feedback")).toHaveText("Already named Japan.");
  await expect(progress(page)).toHaveText("1 / 7 named");
});

test("giving up shows what was named and what was missed", async ({ page }) => {
  await start(page, "pools=group:g7");
  await box(page).pressSequentially("Japan");
  await page.getByRole("button", { name: "Give up" }).click();
  // Asks first, so a stray click doesn't end the game.
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByTestId("clock")).toBeVisible();
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("button", { name: "Yes, give up" }).click();

  await expect(page.getByRole("heading", { name: "Gave up" })).toBeVisible();
  await expect(page.getByTestId("final-count")).toHaveText("1 of 7 countries named");
  await expect(page.getByRole("region", { name: "Named" })).toContainText("Japan");
  const missed = page.getByRole("region", { name: "Missed" });
  await expect(missed).toContainText("Canada");
  await expect(missed).not.toContainText("Japan");

  // The results can be hidden to look at the globe, and brought back.
  await page.getByRole("button", { name: "Explore the globe" }).click();
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page.getByRole("heading", { name: "Gave up" })).toBeVisible();
});

test("home page links to name them all", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Name them all/ }).click();
  await expect(page.getByRole("heading", { name: "Name them all" })).toBeVisible();
});
