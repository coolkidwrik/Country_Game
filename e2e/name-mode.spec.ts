import { expect, test, type Page } from "@playwright/test";
import { COUNTRIES } from "@/data/countries";

const GAME_URL = "/play/name?pools=continent:south-america&include=un&rounds=3&seed=e2e";

const nameOf = (id: string) => COUNTRIES.find((c) => c.id === id)!.name;

/** The target id is only exposed in e2e builds (NEXT_PUBLIC_E2E=1); real players can't see it. */
async function currentTarget(page: Page): Promise<string> {
  const id = await page.getByTestId("prompt").getAttribute("data-country-id");
  expect(id).toBeTruthy();
  return id!;
}

async function answer(page: Page, text: string) {
  const box = page.getByRole("textbox", { name: "Country name" });
  await box.fill(text);
  await box.press("Enter");
}

test("plays a full game of name mode", async ({ page }) => {
  await page.goto(GAME_URL);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Name the highlighted country")).toBeVisible();
  const first = await currentTarget(page);

  // The camera flies to the country and puts it near the middle of the screen.
  await page.waitForFunction(() => window.__globeTest !== undefined);
  await expect
    .poll(async () => {
      const point = await page.evaluate((id) => window.__globeTest!.project(id), first);
      const size = page.viewportSize()!;
      return point !== null && Math.abs(point.x - size.width / 2) < size.width * 0.2;
    })
    .toBe(true);

  // Text that isn't a country doesn't cost a try.
  await answer(page, "Atlantis");
  await expect(page.getByTestId("feedback")).toContainText("isn't a country we know");
  await expect(page.getByLabel("3 tries left")).toBeVisible();

  // A real but wrong country does, and repeating it doesn't cost another.
  const wrong = first === "BRA" ? "ARG" : "BRA";
  await answer(page, nameOf(wrong));
  await expect(page.getByTestId("feedback")).toContainText(`Not ${nameOf(wrong)}`);
  await expect(page.getByLabel("2 tries left")).toBeVisible();
  await answer(page, nameOf(wrong).toLowerCase());
  await expect(page.getByTestId("feedback")).toContainText("You already guessed");
  await expect(page.getByLabel("2 tries left")).toBeVisible();

  // The right answer, typed in lower case.
  await answer(page, nameOf(first).toLowerCase());
  await expect(page.getByTestId("feedback")).toContainText(/Correct! \+[1-4]/); // one wrong guess, so at most 4

  // Round 2: the box is cleared and focused again.
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("prompt")).not.toHaveAttribute("data-country-id", first);
  const box = page.getByRole("textbox", { name: "Country name" });
  await expect(box).toBeFocused();
  await expect(box).toHaveValue("");
  await answer(page, nameOf(await currentTarget(page)));
  await expect(page.getByTestId("feedback")).toContainText("Correct!");

  // Round 3: skip.
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByTestId("feedback")).toContainText("Skipped. That was");

  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Game over" })).toBeVisible();
  await expect(page.getByTestId("final-score")).toContainText("/ 15");
});

test("home page links to name mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Name The globe/ }).click();
  await expect(page.getByRole("heading", { name: "Name mode" })).toBeVisible();
});
