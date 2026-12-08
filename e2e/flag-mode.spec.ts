import { expect, test, type Page } from "@playwright/test";
import { COUNTRIES } from "@/data/countries";

const BASE = "/play/flag?pools=continent:south-america&include=un&rounds=2&seed=e2e";
const nameOf = (id: string) => COUNTRIES.find((c) => c.id === id)!.name;

/** The target id is only exposed in e2e builds (NEXT_PUBLIC_E2E=1); real players can't see it. */
async function currentTarget(page: Page): Promise<string> {
  const id = await page.getByTestId("prompt").getAttribute("data-country-id");
  expect(id).toBeTruthy();
  return id!;
}

async function clickCountry(page: Page, id: string) {
  await page.waitForFunction(() => window.__globeTest !== undefined);
  await page.evaluate((countryId) => window.__globeTest!.lookAt(countryId), id);
  await page.waitForTimeout(150);
  const point = await page.evaluate((countryId) => window.__globeTest!.project(countryId), id);
  expect(point, `${id} should be on screen`).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
}

test("shows a flag whose file name doesn't give the answer away", async ({ page }) => {
  await page.goto(BASE);
  await page.getByRole("button", { name: "Start" }).click();
  const flag = page.getByRole("img", { name: "The flag to identify" });
  await expect(flag).toBeVisible();
  await expect(flag).toHaveAttribute("src", /^\/flags\/[0-9a-f]{12}\.svg$/);
  // The image has really loaded (not a broken image).
  await expect
    .poll(() => flag.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
});

test("answers by clicking the globe", async ({ page }) => {
  await page.goto(BASE);
  await expect(page.getByText("Answer by")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Find the country with this flag")).toBeVisible();

  const first = await currentTarget(page);
  const wrong = first === "BRA" ? "ARG" : "BRA";
  await clickCountry(page, wrong);
  await expect(page.getByTestId("feedback")).toContainText(`That's ${nameOf(wrong)}`);
  await clickCountry(page, first);
  await expect(page.getByTestId("feedback")).toContainText("Correct!");
});

test("answers by typing, and the choice is kept in the URL", async ({ page }) => {
  await page.goto(BASE);
  await page.getByText("Type its name", { exact: true }).click();
  await expect(page.getByLabel("Type its name")).toBeChecked();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/answer=type/);
  await expect(page.getByText("Name the country with this flag")).toBeVisible();

  const box = page.getByRole("textbox", { name: "Country name" });
  const wrong = (await currentTarget(page)) === "BRA" ? "Argentina" : "Brazil";
  await box.fill(wrong);
  await box.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText(`Not ${wrong}`);

  await box.fill(nameOf(await currentTarget(page)));
  await box.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText("Correct!");

  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Game over" })).toBeVisible();
  // The summary shows each country's flag next to its name.
  await expect(page.getByRole("row").nth(1).locator("img")).toHaveAttribute("src", /^\/flags\//);
});
