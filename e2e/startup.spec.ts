import { SIGNED_OUT, apiGet, expect, test } from "./helpers";

test.use({ storageState: SIGNED_OUT });

test("the app starts signed out, and one click opens the dashboard and every section", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  for (const name of ["Organizations", "Contacts", "Deals", "Pipeline"]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  }
});

test("fonts load with requests to Google blocked", async ({ page }) => {
  const googleRequests: string[] = [];
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => {
    googleRequests.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  // Ask the browser to load each brand face; each must come from the bundled files.
  const loaded = await page.evaluate(async () => {
    const specs = ['600 16px "Instrument Sans"', 'italic 400 16px "Instrument Serif"', '500 16px "JetBrains Mono"'];
    const results = await Promise.all(specs.map((spec) => document.fonts.load(spec, "Ab1")));
    return results.map((faces) => faces.some((f) => f.status === "loaded"));
  });
  expect(loaded).toEqual([true, true, true]);
  expect(googleRequests).toEqual([]);
});

test("at 1024px wide every page fits with no sideways scroll of the page", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const deal = (await apiGet<{ id: number; organization_id: number; contact_id: number }[]>(page, "/deals"))[0];
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  const paths = [
    "/",
    "/organizations",
    "/contacts",
    "/deals",
    "/pipeline",
    `/organizations/${deal.organization_id}`,
    `/contacts/${deal.contact_id}`,
    `/deals/${deal.id}`,
  ];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    await expect(page.getByRole("button", { name: /^Your menu/ })).toBeInViewport({ ratio: 1 });
  }
  const searchWidth = async () => (await page.getByRole("search").boundingBox())!.width;
  const narrow = await searchWidth();
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(narrow).toBeLessThan(await searchWidth());
});
