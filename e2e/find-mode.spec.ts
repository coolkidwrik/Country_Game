import { expect, test, type Page } from "@playwright/test";

// Fixed seed + a pool of large countries → the same, easy-to-click rounds on every run.
const GAME_URL = "/play/find?pools=continent:south-america&include=un&rounds=3&seed=e2e";

/** Rotates the globe to a country and clicks it, using the test hook (see E2EHooks.tsx). */
async function clickCountry(page: Page, id: string) {
  await page.waitForFunction(() => window.__globeTest !== undefined);
  await page.evaluate((countryId) => window.__globeTest!.lookAt(countryId), id);
  await page.waitForTimeout(150); // let the frame render with the new camera
  const point = await page.evaluate((countryId) => window.__globeTest!.project(countryId), id);
  expect(point, `${id} should be on screen`).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
}

async function currentTarget(page: Page): Promise<string> {
  const id = await page.getByTestId("prompt").getAttribute("data-country-id");
  expect(id).toBeTruthy();
  return id!;
}

test("home page links to find mode", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "CKWrik’s Globe Quiz" })).toBeVisible();
  await page.getByRole("link", { name: /^Find/ }).click();
  await expect(page).toHaveURL(/\/play\/find/);
  await expect(page.getByRole("heading", { name: "Find mode" })).toBeVisible();
});

test("plays a full game of find mode", async ({ page }) => {
  await page.goto(GAME_URL);
  await expect(page.getByText(/Challenge link/)).toBeVisible();
  await expect(page.getByText("3 of 12 countries")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();

  // Round 1: one wrong click, then the right one.
  const first = await currentTarget(page);
  const wrong = first === "BRA" ? "ARG" : "BRA";
  await clickCountry(page, wrong);
  await expect(page.getByTestId("feedback")).toContainText("That's");
  await expect(page.getByLabel("2 tries left")).toBeVisible();

  await clickCountry(page, first);
  await expect(page.getByTestId("feedback")).toContainText(/Correct! \+[1-4]/); // one wrong click, so at most 4
  await expect(page.getByTestId("score")).toHaveText(/^[1-4]$/);

  // Round 2: skip, which reveals the answer.
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("prompt")).not.toHaveAttribute("data-country-id", first);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByTestId("feedback")).toContainText("Skipped. That was");

  // Round 3: answer correctly.
  await page.keyboard.press("Enter");
  await clickCountry(page, await currentTarget(page));
  await expect(page.getByTestId("feedback")).toContainText("Correct!");

  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Game over" })).toBeVisible();
  await expect(page.getByTestId("final-score")).toContainText("/ 15");
  await expect(page.getByRole("row")).toHaveCount(4); // header + 3 rounds
});

test("the same seed gives the same countries", async ({ page }) => {
  const targets: string[] = [];
  for (let i = 0; i < 2; i++) {
    await page.goto(GAME_URL);
    await page.getByRole("button", { name: "Start" }).click();
    targets.push(await currentTarget(page));
  }
  expect(targets[0]).toBe(targets[1]);
});

test("dragging the globe is not counted as a guess", async ({ page }) => {
  await page.goto(GAME_URL);
  await page.getByRole("button", { name: "Start" }).click();
  const target = await currentTarget(page);
  const other = target === "BRA" ? "ARG" : "BRA";
  await page.waitForFunction(() => window.__globeTest !== undefined);
  await page.evaluate((id) => window.__globeTest!.lookAt(id), other);
  await page.waitForTimeout(150);
  const point = await page.evaluate((id) => window.__globeTest!.project(id), other);

  await page.mouse.move(point!.x, point!.y);
  await page.mouse.down();
  await page.mouse.move(point!.x + 80, point!.y + 10, { steps: 8 });
  await page.mouse.up();

  await expect(page.getByLabel("3 tries left")).toBeVisible();
  await expect(page.getByTestId("feedback")).not.toContainText("That's");
});

test("groups narrow the selected region down", async ({ page }) => {
  await page.goto("/play/find");
  await page.getByRole("button", { name: "Africa", exact: true }).click();
  await page.getByRole("button", { name: "Landlocked", exact: true }).click();
  await expect(page.getByText("10 of 16 countries")).toBeVisible();

  await page.getByRole("button", { name: "Doubly landlocked" }).click();
  await page.getByRole("button", { name: "all groups" }).click();
  await expect(page.getByText("No countries match these settings.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeDisabled();
});
