import { expect, test } from "@playwright/test";

test("the app opens on the dashboard with every section in the sidebar", async ({ page }) => {
  await page.goto("/");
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
  const deal = (await (await page.request.get("/api/deals")).json())[0] as { id: number; organization_id: number; contact_id: number };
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
  }
});
