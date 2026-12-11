import type { Page } from "@playwright/test";
import { apiGet, drawer, expect, test } from "./helpers";

type Dashboard = {
  tiles: {
    open_value: number;
    open_deals: number;
    late_deals: number;
    expected_revenue: number;
    revenue_won: number;
    revenue_won_this_month: number;
    deals_won: number;
    win_rate: number | null;
  };
  months: { label: string; month: string }[];
};
type Deal = { id: number; name: string; stage: string; value: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const tile = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

async function axisLabels(page: Page, chart: string) {
  const region = page.getByRole("region", { name: chart });
  await expect(region.locator(".recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value").first()).toBeVisible();
  // SVG text has no innerText, so read textContent.
  return region.locator(".recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value").evaluateAll((els) => els.map((el) => el.textContent ?? ""));
}

test("the tiles match the sample data", async ({ page }) => {
  const { tiles } = await apiGet<Dashboard>(page, "/dashboard");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

  await expect(tile(page, "Open pipeline")).toContainText(money(tiles.open_value));
  await expect(tile(page, "Open pipeline")).toContainText(`${tiles.open_deals} open deals`);
  await expect(tile(page, "Open pipeline")).toContainText(`${tiles.late_deals} late`);
  await expect(tile(page, "Expected revenue")).toContainText(money(tiles.expected_revenue));
  await expect(tile(page, "Revenue won")).toContainText(money(tiles.revenue_won));
  await expect(tile(page, "Revenue won")).toContainText(`${money(tiles.revenue_won_this_month)} this month`);
  await expect(tile(page, "Deals won")).toContainText(String(tiles.deals_won));
  await expect(tile(page, "Deals won")).toContainText(`${tiles.win_rate}%`);

  // The sample data has 18 open deals, 3 of them late, 17 won and 8 lost.
  expect([tiles.open_deals, tiles.late_deals, tiles.deals_won]).toEqual([18, 3, 17]);
  expect(tiles.win_rate).toBe(68);
});

test("the charts show 12 months ending this month", async ({ page }) => {
  await page.goto("/");
  const now = new Date();
  const expected = Array.from({ length: 12 }, (_, i) => MONTHS[(now.getMonth() + 1 + i) % 12]);
  expect(await axisLabels(page, "Revenue won by month")).toEqual(expected);
  expect(await axisLabels(page, "Deals won and lost")).toEqual(expected);
  for (const name of ["Open pipeline by stage", "Sales funnel", "Follow-ups", "Recent activity"]) {
    await expect(page.getByRole("region", { name })).toBeVisible();
  }
  await expect(page.getByRole("region", { name: "Sales funnel" })).toContainText("Won");
});

test("a chart tooltip shows the exact dollar figure", async ({ page }) => {
  const { months } = await apiGet<Dashboard & { months: { won_value: number; label: string; year: number }[] }>(page, "/dashboard");
  const last = months[months.length - 1];
  await page.goto("/");
  const chart = page.getByRole("region", { name: "Revenue won by month" }).locator(".recharts-surface");
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width - 12, box.y + box.height / 2);
  const tooltip = page.locator(".chart-tip");
  await expect(tooltip).toContainText(`${last.label} ${last.year}`);
  await expect(tooltip).toContainText(money(last.won_value));
});

test("marking a deal Won changes the figures after returning to the dashboard", async ({ page }) => {
  const before = await apiGet<Dashboard>(page, "/dashboard");
  const deals = await apiGet<Deal[]>(page, "/deals");
  const deal = deals.find((d) => d.stage === "negotiation")!;
  await page.goto("/");
  await expect(tile(page, "Deals won")).toContainText(String(before.tiles.deals_won));

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit deal" }).click();
  const form = drawer(page, "Edit deal");
  await form.getByLabel("Stage").selectOption({ label: "Won" });
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(tile(page, "Deals won")).toContainText(String(before.tiles.deals_won + 1));
  await expect(tile(page, "Revenue won")).toContainText(money(before.tiles.revenue_won + deal.value));
  await expect(tile(page, "Open pipeline")).toContainText(`${before.tiles.open_deals - 1} open deals`);
  await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem").first()).toContainText(
    "Moved from Negotiation to Won",
  );
});

test("adding a follow-up shows it on the dashboard", async ({ page }) => {
  const contacts = await apiGet<{ id: number; name: string }[]>(page, "/contacts");
  const contact = contacts[0];
  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  const form = drawer(page, "Log activity");
  await form.getByLabel("Description").fill("Send the pricing sheet");
  const soon = new Date();
  soon.setDate(soon.getDate() + 2);
  const pad = (n: number) => String(n).padStart(2, "0");
  await form.getByLabel("Follow-up date (optional)").fill(`${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}`);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();

  await page.getByRole("link", { name: "Dashboard" }).click();
  const followUps = page.getByRole("region", { name: "Follow-ups" });
  const item = followUps.getByRole("listitem").filter({ hasText: "Send the pricing sheet" });
  await expect(item).toContainText(contact.name);
  await expect(item).toContainText(`${soon.getDate()} ${MONTHS[soon.getMonth()]}`);
  await expect(followUps).toContainText("9 upcoming");
});

test("overdue follow-ups come first and are marked overdue", async ({ page }) => {
  await page.goto("/");
  const items = page.getByRole("region", { name: "Follow-ups" }).getByRole("listitem");
  // The sample data has 4 overdue and 8 upcoming follow-ups.
  await expect(items).toHaveCount(12);
  for (let i = 0; i < 4; i++) await expect(items.nth(i)).toContainText("Overdue");
  for (let i = 4; i < 12; i++) await expect(items.nth(i)).not.toContainText("Overdue");
  await expect(page.getByRole("region", { name: "Follow-ups" })).toContainText("4 overdue · 8 upcoming");
});
