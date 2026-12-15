import { expect, test } from "@playwright/test";

test("home page has the header, footer links and every mode", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("CKWrik's Globe Quiz");
  await expect(page.getByRole("banner").getByRole("link")).toHaveText("CKWrik’s Globe Quiz");

  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "CKWrik on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/coolkidwrik",
  );
  await expect(footer.getByRole("link", { name: "CKWrik on LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/wrik-sen/",
  );
  await expect(footer.getByRole("link", { name: "CKWrik on Portfolio" })).toHaveAttribute(
    "href",
    "https://ckwrik.vercel.app/",
  );
  await expect(footer.getByRole("link", { name: "Source code on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/coolkidwrik/Country_Game",
  );

  const drawing = footer.getByRole("link", { name: /^Contributions of Sharon/ });
  await expect(drawing).toBeVisible();
  await drawing.hover();
  await expect(footer.getByText("Contributions of Sharon", { exact: true })).toBeVisible();

  const modes = page.getByRole("region", { name: "Modes" }).getByRole("link");
  await expect(modes).toHaveCount(6);
});

test("game pages have no site header or footer, and a way back to the modes", async ({ page }) => {
  await page.goto("/play/name");
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await page.getByRole("link", { name: "All modes" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("unknown pages show the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This place isn’t on the map" })).toBeVisible();
  await page.getByRole("link", { name: "Back to the modes" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("shares a social preview image", async ({ page, request }) => {
  await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toBeTruthy();
  const response = await request.get(new URL(image!).pathname);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toBe("image/png");
});

test("the same globe carries on from the home page into a mode and back", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveCount(1);
  // Tag the canvas: if the globe were rebuilt, the new canvas wouldn't have the tag.
  await canvas.evaluate((el) => (el.dataset.mark = "home"));

  await page.getByRole("link", { name: /^Find/ }).click();
  await expect(page.getByRole("heading", { name: "Find mode" })).toBeVisible();
  await expect(page.locator('canvas[data-mark="home"]')).toHaveCount(1);
  await expect(page.locator("canvas")).toHaveCount(1);

  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByTestId("prompt")).toBeVisible();
  await expect(page.locator('canvas[data-mark="home"]')).toHaveCount(1);

  await page.getByRole("button", { name: "Quit" }).click();
  await page.getByRole("link", { name: "All modes" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('canvas[data-mark="home"]')).toHaveCount(1);
});

test("pages that don't use the globe don't load it", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "This place isn’t on the map" })).toBeVisible();
  await expect(page.getByTestId("globe-stage")).toHaveCount(0);
});

test("changing page keeps the globe turned the same way and eases the zoom back", async ({
  page,
}) => {
  const camera = () => page.evaluate(() => window.__globeTest!.camera());
  const angle = (a: number[], b: number[]) =>
    Math.acos(Math.min(1, a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!));

  await page.goto("/");
  await page.waitForFunction(() => window.__globeTest !== undefined);
  const home = await camera();

  // Into a mode: no swing across the globe (only the slow auto-rotation moves it).
  await page.getByRole("link", { name: /^Name The globe/ }).click();
  await expect(page.getByRole("heading", { name: "Name mode" })).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(angle(home.direction, (await camera()).direction)).toBeLessThan(0.35);

  // A round flies in close to each country...
  await page.getByRole("button", { name: "Start" }).click();
  await expect.poll(async () => (await camera()).distance).toBeLessThan(home.distance - 0.3);

  // ...and going back to the home page eases back out, rather than jumping. The page records
  // the camera distance on every frame (client-side navigation keeps the window).
  await page.getByRole("button", { name: "Quit" }).click();
  const start = (await camera()).distance;
  await page.evaluate(() => {
    const w = window as unknown as { __distances: number[] };
    w.__distances = [];
    const tick = () => {
      if (window.__globeTest) w.__distances.push(window.__globeTest.camera().distance);
      if (w.__distances.length < 600) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.getByRole("link", { name: "All modes" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(async () => (await camera()).distance).toBeCloseTo(home.distance, 2);
  const distances = await page.evaluate(
    () => (window as unknown as { __distances: number[] }).__distances,
  );
  const between = distances.filter((d) => d > start + 0.05 && d < home.distance - 0.05);
  expect(between.length).toBeGreaterThan(2);
});

test("search engines get robots.txt, a sitemap of every mode, and canonical URLs", async ({
  page,
  request,
}) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain("Sitemap: https://ckwrik-country-game.vercel.app/sitemap.xml");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of [
    "",
    "/play/find",
    "/play/name",
    "/play/outline",
    "/play/flag",
    "/play/merge",
    "/play/all",
  ]) {
    expect(sitemap).toContain(`<loc>https://ckwrik-country-game.vercel.app${path}</loc>`);
  }

  // A challenge link: its own title and preview picture, but the mode page as its canonical URL.
  await page.goto("/play/find?seed=abc&pools=continent:africa");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://ckwrik-country-game.vercel.app/play/find",
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Find mode · CKWrik's Globe Quiz",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://ckwrik-country-game.vercel.app/og-image.png",
  );
  // No og:url: some apps would send people there instead of to the challenge link.
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
});
