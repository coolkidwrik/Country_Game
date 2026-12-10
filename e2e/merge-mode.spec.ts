import { expect, test, type Page } from "@playwright/test";
import { COUNTRIES } from "@/data/countries";

const GAME_URL = "/play/merge?pools=continent:south-america&include=un&rounds=2&seed=e2e";
const nameOf = (id: string) => COUNTRIES.find((c) => c.id === id)!.name;

/** Both countries of the round. Only exposed in e2e builds (NEXT_PUBLIC_E2E=1). */
async function currentPair(page: Page): Promise<[string, string]> {
  const ids = await page.getByTestId("prompt").getAttribute("data-country-id");
  const pair = ids?.split(",") ?? [];
  expect(pair).toHaveLength(2);
  return pair as [string, string];
}

async function answer(page: Page, text: string) {
  const box = page.getByRole("textbox", { name: "Country name" });
  await box.fill(text);
  await box.press("Enter");
}

test("names both countries of a merged shape", async ({ page }) => {
  await page.goto(GAME_URL);
  // With a seed in the link the pairs are fixed, so the count is exact (no "about").
  await expect(page.getByText(/^2 of \d+ merges$/)).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Find the missing border and name both countries")).toBeVisible();

  const [first, second] = await currentPair(page);
  const slots = page.getByRole("list", { name: "Countries named so far" });
  await expect(slots.getByRole("listitem")).toHaveText(["?", "?"]);

  // The first country: the round carries on, and the slot fills in.
  await answer(page, nameOf(second));
  await expect(page.getByTestId("feedback")).toContainText(`✓ ${nameOf(second)}! One more to go.`);
  await expect(slots.getByRole("listitem")).toHaveText([`✓ ${nameOf(second)}`, "?"]);

  // Naming it again doesn't count; a wrong country costs a try.
  await answer(page, nameOf(second));
  await expect(page.getByTestId("feedback")).toContainText("You already found");
  await answer(page, "Japan");
  await expect(page.getByTestId("feedback")).toContainText("Not Japan");
  await expect(page.getByLabel("2 tries left")).toBeVisible();

  // The second country ends the round.
  await answer(page, nameOf(first));
  await expect(page.getByTestId("feedback")).toContainText("Correct!");

  // Round 2: skip, which names both.
  await page.keyboard.press("Enter");
  const [third, fourth] = await currentPair(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByTestId("feedback")).toContainText(
    `That was ${nameOf(third)} and ${nameOf(fourth)}`,
  );

  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Game over" })).toBeVisible();
  // Two rounds of two countries: the best possible score is 20.
  await expect(page.getByTestId("final-score")).toContainText("/ 20");
});

test("the two countries of a round are always neighbours from the chosen pool", async ({
  page,
}) => {
  await page.goto(GAME_URL);
  await page.getByRole("button", { name: "Start" }).click();
  const [a, b] = await currentPair(page);
  const southAmerica = COUNTRIES.filter((c) => c.continent === "South America").map((c) => c.id);
  expect(southAmerica).toContain(a);
  expect(southAmerica).toContain(b);
  expect(a).not.toBe(b);
});

test("always shows borders, so there's no borders setting", async ({ page }) => {
  await page.goto("/play/merge?borders=0");
  await expect(page.getByRole("heading", { name: "Spot the merge" })).toBeVisible();
  await expect(page.getByText("Show borders")).toHaveCount(0);
  // The setting is also ignored in the link: the game's URL keeps borders on.
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/borders=1/);
});

test("estimates the count when there's no seed yet", async ({ page }) => {
  await page.goto("/play/merge?pools=continent:europe&rounds=5");
  await expect(page.getByText(/^5 of about \d+ merges$/)).toBeVisible();
});

test("says so when the pool has no neighbours to merge", async ({ page }) => {
  // Papua New Guinea's only land neighbour is Indonesia, which is in Asia.
  await page.goto("/play/merge?pools=continent:oceania&include=un");
  await expect(page.getByText("No merges match these settings.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeDisabled();
});
