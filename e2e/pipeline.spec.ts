import type { Locator, Page } from "@playwright/test";
import { apiGet, drawer, expect, signedInHeaders, test } from "./helpers";

type Deal = {
  id: number;
  name: string;
  stage: string;
  position: number;
  is_late: boolean;
  value: number;
  organization_id: number | null;
};

const column = (page: Page, name: string) => page.getByRole("region", { name: `${name} column` });
const card = (page: Page, id: number) => page.locator(`[data-deal-id="${id}"]`);

async function cardIds(page: Page, name: string): Promise<number[]> {
  const ids = await column(page, name).locator("[data-deal-id]").evaluateAll((els) =>
    els.map((el) => Number(el.getAttribute("data-deal-id"))),
  );
  return ids;
}

async function stageDeals(page: Page, stage: string) {
  const deals = await apiGet<Deal[]>(page, "/deals");
  return deals.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position);
}

/** Drag with the mouse in small steps, as dnd-kit's pointer sensor needs. */
async function drag(page: Page, from: Locator, to: Locator, where: "top" | "bottom") {
  // Scroll so both cards are on screen; the mouse can't reach past the viewport.
  await page.evaluate(
    ([f, t]) => {
      const a = f!.getBoundingClientRect();
      const b = t!.getBoundingClientRect();
      const middle = (Math.min(a.top, b.top) + Math.max(a.bottom, b.bottom)) / 2;
      window.scrollBy(0, middle - window.innerHeight / 2);
    },
    [await from.elementHandle(), await to.elementHandle()],
  );
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const startX = a.x + a.width / 2;
  const startY = a.y + a.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 8, startY + 8, { steps: 4 });
  const targetX = b.x + b.width / 2;
  const targetY = where === "top" ? b.y + 4 : b.y + b.height - 4;
  await page.mouse.move(targetX, targetY, { steps: 25 });
  await page.waitForTimeout(200);
  await page.mouse.move(targetX, targetY + 2, { steps: 3 });
  await page.mouse.up();
}

async function headerValue(page: Page, name: string) {
  return column(page, name).getByTestId("column-value").innerText();
}

test("drag to another column changes stage and probability, and totals change as soon as it drops", async ({ page }) => {
  const [moving] = await stageDeals(page, "new");
  const [firstQualified] = await stageDeals(page, "qualified");
  await page.goto("/pipeline");
  const newBefore = await headerValue(page, "New");
  const qualifiedBefore = await headerValue(page, "Qualified");
  const openValueBefore = await page.getByTestId("summary-expected").innerText();

  // Hold the server's reply so we can see the totals change before it arrives.
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/deals/*/move", async (route) => {
    await held;
    await route.continue();
  });

  await drag(page, card(page, moving.id), card(page, firstQualified.id), "top");
  await expect(column(page, "Qualified").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  expect(await headerValue(page, "New")).not.toBe(newBefore);
  expect(await headerValue(page, "Qualified")).not.toBe(qualifiedBefore);
  expect(await page.getByTestId("summary-expected").innerText()).not.toBe(openValueBefore);
  await expect(card(page, moving.id)).toContainText("25%");
  release();

  await expect.poll(async () => (await apiGet<Deal>(page, `/deals/${moving.id}`)).stage).toBe("qualified");
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await page.getByRole("searchbox").fill(moving.name);
  const row = page.getByRole("row", { name: new RegExp(moving.name) });
  await expect(row).toContainText("Qualified");
  await expect(row).toContainText("25%");
});

test("drag lower and higher within a column, and the order is kept after a reload", async ({ page }) => {
  await page.goto("/pipeline");
  const start = await cardIds(page, "New");
  expect(start.length).toBeGreaterThanOrEqual(3);

  await drag(page, card(page, start[0]), card(page, start[2]), "bottom");
  await expect.poll(() => cardIds(page, "New")).not.toEqual(start);
  const afterDown = await cardIds(page, "New");
  expect(afterDown.indexOf(start[0])).toBeGreaterThan(0);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect.poll(() => cardIds(page, "New")).toEqual(afterDown);

  const last = afterDown[afterDown.length - 1];
  await drag(page, card(page, last), card(page, afterDown[0]), "top");
  await expect.poll(async () => (await cardIds(page, "New"))[0]).toBe(last);
  const afterUp = await cardIds(page, "New");
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect.poll(() => cardIds(page, "New")).toEqual(afterUp);
});

test("add a deal in a column and it starts at that stage, at the top", async ({ page }) => {
  await page.goto("/pipeline");
  await column(page, "Negotiation").getByRole("button", { name: "Add deal" }).click();
  const form = drawer(page, "Add deal");
  await expect(form.getByLabel("Stage")).toHaveValue("negotiation");
  await expect(form.getByLabel("Probability")).toHaveValue("75");
  await form.getByLabel("Name").fill("Board-made deal");
  await form.getByLabel("Organization").selectOption({ label: "Atlas Freight" });
  await form.getByLabel("Main contact").selectOption({ index: 1 });
  await form.getByLabel("Value (£)").fill("9000");
  await form.getByLabel("Close date").fill("2030-01-15");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await expect(column(page, "Negotiation").locator("[data-deal-id]").first()).toContainText("Board-made deal");
});

test("a late deal moved to Won gets 100%, keeps its past close date and loses its Late badge", async ({ page }) => {
  type Full = Deal & { probability: number; close_date: string };
  const deals = await apiGet<Full[]>(page, "/deals");
  const late = deals.find((d) => d.is_late)!;
  const [firstWon] = await stageDeals(page, "won");
  await page.goto("/pipeline");
  await expect(card(page, late.id)).toContainText("Late");
  await drag(page, card(page, late.id), card(page, firstWon.id), "top");
  await expect(column(page, "Won").locator(`[data-deal-id="${late.id}"]`)).toBeVisible();
  await expect(card(page, late.id)).not.toContainText("Late");
  await expect.poll(async () => (await apiGet<Full>(page, `/deals/${late.id}`)).stage).toBe("won");
  const updated = await apiGet<Full>(page, `/deals/${late.id}`);
  expect(updated.probability).toBe(100);
  expect(updated.is_late).toBe(false);
  expect(updated.close_date).toBe(late.close_date); // already in the past, so kept (spec BR-2)
  await page.reload();
  await expect(card(page, late.id)).not.toContainText("Late");
});

test("an on-time deal moved to Won gets today's date", async ({ page }) => {
  type Full = Deal & { close_date: string };
  const deals = await apiGet<Full[]>(page, "/deals");
  const onTime = deals.find((d) => d.stage === "negotiation" && !d.is_late)!;
  const [firstWon] = await stageDeals(page, "won");
  await page.goto("/pipeline");
  await drag(page, card(page, onTime.id), card(page, firstWon.id), "top");
  await expect.poll(async () => (await apiGet<Full>(page, `/deals/${onTime.id}`)).stage).toBe("won");
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  expect((await apiGet<Full>(page, `/deals/${onTime.id}`)).close_date).toBe(today);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  await expect(card(page, onTime.id)).toContainText(`${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`);
});

test("the summary search narrows the cards", async ({ page }) => {
  const deals = await apiGet<Deal[]>(page, "/deals");
  const target = deals[0];
  await page.goto("/pipeline");
  await expect(page.locator("[data-deal-id]")).toHaveCount(43);
  await page.getByRole("searchbox", { name: "Search deals" }).fill(target.name);
  await expect(card(page, target.id)).toBeVisible();
  expect(await page.locator("[data-deal-id]").count()).toBeLessThan(43);
  await page.getByRole("searchbox", { name: "Search deals" }).fill("");
  await expect(page.locator("[data-deal-id]")).toHaveCount(43);
});

test("a card picked up with Space and moved with the arrow keys lands in its new place", async ({ page }) => {
  const [moving] = await stageDeals(page, "proposal");
  await page.goto("/pipeline");
  await card(page, moving.id).focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(150);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(250);
  await page.keyboard.press("Space");
  await expect(column(page, "Negotiation").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  await expect.poll(async () => (await apiGet<Deal>(page, `/deals/${moving.id}`)).stage).toBe("negotiation");
  await page.reload();
  await expect(column(page, "Negotiation").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
});

test("a deal whose organization was deleted shows No organization and can still be dragged", async ({ page }) => {
  const [orphan] = await stageDeals(page, "new");
  const headers = await signedInHeaders();
  expect((await page.request.delete(`/api/organizations/${orphan.organization_id}`, { headers })).ok()).toBe(true);
  const [firstProposal] = await stageDeals(page, "proposal");
  await page.goto("/pipeline");
  await expect(card(page, orphan.id)).toContainText("No organization");
  await drag(page, card(page, orphan.id), card(page, firstProposal.id), "top");
  await expect.poll(async () => (await apiGet<Deal>(page, `/deals/${orphan.id}`)).stage).toBe("proposal");
});

test("a failed save puts the card back and says so", async ({ page, consoleProblems }) => {
  const [moving] = await stageDeals(page, "new");
  const [firstLost] = await stageDeals(page, "lost");
  await page.route("**/api/deals/*/move", (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.goto("/pipeline");
  const lostBefore = await headerValue(page, "Lost");
  await drag(page, card(page, moving.id), card(page, firstLost.id), "top");
  await expect(page.getByRole("alert")).toContainText("couldn't be moved");
  await expect(column(page, "New").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  expect(await headerValue(page, "Lost")).toBe(lostBefore);
  // The forced 500 is expected here; anything else still fails the test.
  const unexpected = consoleProblems.filter((p) => !p.includes("500"));
  consoleProblems.length = 0;
  expect(unexpected).toEqual([]);
});
