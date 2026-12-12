import type { Locator, Page } from "@playwright/test";
import { apiGet, drawer, expect, test } from "./helpers";

// Colours from spec VD-2, as the browser reports them.
const LIGHT_PAGE = "rgb(240, 244, 245)"; // #F0F4F5
const DARK_PAGE = "rgb(4, 35, 46)"; // #04232E
const WHITE = "rgb(255, 255, 255)";
const BLACK = "rgb(0, 0, 0)";
const MIDNIGHT = "rgb(7, 59, 76)"; // #073B4C, the pipeline columns in dark mode
const SEA_MIST = "rgb(205, 216, 219)"; // #CDD8DB, text in dark mode

type Deal = { id: number; name: string };

const html = (page: Page) => page.locator("html");
const darkModeSwitch = (page: Page) => page.getByRole("switch", { name: "Dark mode" });
const background = (locator: Locator, colour: string) =>
  expect(locator).toHaveCSS("background-color", colour);

async function expectLight(page: Page) {
  await expect(html(page)).not.toHaveAttribute("data-theme");
  await background(page.locator("body"), LIGHT_PAGE);
  await background(page.locator(".panel").first(), WHITE);
  await expect(darkModeSwitch(page)).toHaveAttribute("aria-checked", "false");
}

async function expectDark(page: Page) {
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await background(page.locator("body"), DARK_PAGE);
  await expect(page.locator("body")).toHaveCSS("color", SEA_MIST);
  await background(page.locator(".panel").first(), BLACK);
  await expect(darkModeSwitch(page)).toHaveAttribute("aria-checked", "true");
}

async function switchToDark(page: Page) {
  await page.goto("/");
  await darkModeSwitch(page).click();
  await expectDark(page);
}

test("the app opens in light mode and the toggle turns it dark without a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expectLight(page);

  // A reload would wipe this marker.
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  await darkModeSwitch(page).click();
  await expectDark(page);
  expect(await page.evaluate(() => "sameDocument" in window)).toBe(true);
});

test("dark mode is still there after a reload, before the app has drawn anything", async ({ page }) => {
  await switchToDark(page);
  // Readystate "interactive" comes after the HTML is read and before the app's module runs.
  await page.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      if (document.readyState !== "interactive") return;
      Object.assign(window, {
        beforeApp: {
          mode: document.documentElement.getAttribute("data-theme"),
          appDrawn: (document.getElementById("root")?.childElementCount ?? 0) > 0,
        },
      });
    });
  });
  await page.reload();
  await expectDark(page);
  const beforeApp = await page.evaluate(() => (window as unknown as { beforeApp: unknown }).beforeApp);
  expect(beforeApp).toEqual({ mode: "dark", appDrawn: false });
});

test("every section, the drawer, the delete dialog and chart tooltips are dark", async ({ page }) => {
  const [deal] = await apiGet<Deal[]>(page, "/deals");
  await switchToDark(page);

  const chart = page.getByRole("region", { name: "Revenue won by month" }).locator(".recharts-surface");
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width - 12, box.y + box.height / 2);
  await background(page.locator(".chart-tip"), MIDNIGHT);
  await expect(page.locator(".chart-tip")).toHaveCSS("color", SEA_MIST);

  for (const [url, title] of [
    ["/organizations", "Organizations"],
    ["/contacts", "Contacts"],
    ["/deals", "Deals"],
    [`/deals/${deal.id}`, deal.name],
  ]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expectDark(page);
  }

  await page.goto("/pipeline");
  await expectDark(page);
  await background(page.getByRole("region", { name: "New column" }), MIDNIGHT);
  await background(page.locator(".card").first(), BLACK);

  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await background(drawer(page, "Add organization"), BLACK);
  await page.getByRole("button", { name: "Close" }).click();

  await page.locator("table.data-table tbody tr").first().getByRole("button", { name: /^Delete/ }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete organization" });
  await background(dialog, BLACK);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});

test("switching back to light mode is remembered too", async ({ page }) => {
  await switchToDark(page);
  await darkModeSwitch(page).click();
  await expectLight(page);
  await page.reload();
  await expectLight(page);
  expect(await page.evaluate(() => localStorage.getItem("accountable-mode"))).toBe("light");
});
