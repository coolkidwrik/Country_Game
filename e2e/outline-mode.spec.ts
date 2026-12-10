import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { COUNTRIES } from "@/data/countries";

const BASE = "/play/outline?pools=continent:south-america&include=un&rounds=2&seed=e2e";
const nameOf = (id: string) => COUNTRIES.find((c) => c.id === id)!.name;

/** The target id is only exposed in e2e builds (NEXT_PUBLIC_E2E=1); real players can't see it. */
async function currentTarget(page: Page): Promise<string> {
  const id = await page.getByTestId("prompt").getAttribute("data-country-id");
  expect(id).toBeTruthy();
  return id!;
}

test("names countries from their outline by typing (the default)", async ({ page }) => {
  await page.goto(BASE);
  await expect(page.getByLabel("Type its name")).toBeChecked();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Name the country with this shape")).toBeVisible();

  const outline = page.getByRole("img", { name: "The outline of the country to identify" });
  await expect(outline).toBeVisible();
  // A real shape, not an empty box.
  await expect(outline.locator("path")).toHaveAttribute("d", /^M[\d. ]{20,}/);

  const box = page.getByRole("textbox", { name: "Country name" });
  await box.fill(nameOf(await currentTarget(page)));
  await box.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText("Correct!");

  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByTestId("feedback")).toContainText("Skipped. That was");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Game over" })).toBeVisible();
});

test("can be answered by clicking the globe instead", async ({ page }) => {
  await page.goto(`${BASE}&answer=click-globe`);
  await expect(page.getByLabel("Click it on the globe")).toBeChecked();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Find the country with this shape")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Country name" })).toHaveCount(0);

  const target = await currentTarget(page);
  await page.waitForFunction(() => window.__globeTest !== undefined);
  await page.evaluate((id) => window.__globeTest!.lookAt(id), target);
  await page.waitForTimeout(150);
  const point = await page.evaluate((id) => window.__globeTest!.project(id), target);
  await page.mouse.click(point!.x, point!.y);
  await expect(page.getByTestId("feedback")).toContainText("Correct!");
});

test("only the outline page downloads the outline data", async ({ browser, request }) => {
  // A fresh context per page, so nothing comes from the cache.
  const scriptsOf = async (path: string) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const urls = new Set<string>();
    page.on("response", (response) => {
      if (response.url().endsWith(".js")) urls.add(response.url());
    });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await context.close();
    return urls;
  };
  // A fragment of Kenya's outline: present only in the script that carries the outline data.
  // (Read from the file directly: Playwright's loader can't import JSON through data/outlines.ts.)
  const outlines = JSON.parse(readFileSync("data/outlines.generated.json", "utf8"));
  const sample: string = outlines.KEN.slice(0, 40);
  const containsOutlines = async (urls: Set<string>) => {
    for (const url of urls) {
      if ((await (await request.get(url)).text()).includes(sample)) return true;
    }
    return false;
  };

  expect(await containsOutlines(await scriptsOf("/play/outline"))).toBe(true);
  expect(await containsOutlines(await scriptsOf("/play/find"))).toBe(false);
  expect(await containsOutlines(await scriptsOf("/"))).toBe(false);
});

test("home page links to outline mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Outline/ }).click();
  await expect(page.getByRole("heading", { name: "Outline mode" })).toBeVisible();
});
