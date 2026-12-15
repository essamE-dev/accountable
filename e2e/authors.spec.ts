import { DANIEL, MAYA, browserSignedInAs, apiGet, drawer, expect, test } from "./helpers";

test("one teammate adds a deal, another edits, moves and logs a call on it, and both names show", async ({ page, browser }) => {
  const [organization] = await apiGet<{ id: number; name: string }[]>(page, "/organizations");
  const { contacts } = await apiGet<{ contacts: { name: string }[] }>(page, `/organizations/${organization.id}`);

  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  const form = drawer(page, "Add deal");
  await form.getByLabel("Name").fill("Shared deal");
  await form.getByLabel("Organization").selectOption({ label: organization.name });
  await form.getByLabel("Main contact").selectOption({ label: contacts[0].name });
  await form.getByLabel("Value").fill("5000");
  await form.getByLabel("Close date").fill("2030-01-31");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  const deals = await apiGet<{ id: number; name: string }[]>(page, "/deals");
  const address = `/deals/${deals.find((deal) => deal.name === "Shared deal")!.id}`;
  await page.goto(address);
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText(`Added by ${MAYA.name}`);
  await expect(details).toContainText(`Last changed by ${MAYA.name}`);

  const context = await browser.newContext({ storageState: await browserSignedInAs(DANIEL.email), baseURL: new URL(page.url()).origin });
  const daniels = await context.newPage();
  await daniels.goto(address);
  await daniels.getByRole("button", { name: "Edit deal" }).click();
  const edit = drawer(daniels, "Edit deal");
  await edit.getByLabel("Value").fill("6000");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await daniels.getByRole("button", { name: "Log activity" }).click();
  const log = drawer(daniels, "Log activity");
  await log.getByLabel("Description").fill("Called about the shared deal");
  await log.getByRole("button", { name: "Save" }).click();
  await expect(log).toBeHidden();

  await daniels.goto("/pipeline");
  const card = daniels.locator(".card", { hasText: "Shared deal" });
  await card.focus();
  // The board needs a moment after each key, as in pipeline.spec.ts.
  await daniels.keyboard.press("Space");
  await daniels.waitForTimeout(150);
  await daniels.keyboard.press("ArrowRight");
  await daniels.waitForTimeout(250);
  const moved = daniels.waitForResponse((response) => response.url().endsWith("/move") && response.ok());
  await daniels.keyboard.press("Space");
  await moved;
  await context.close();

  // Maya sees what Daniel did after a refresh.
  await page.reload();
  await expect(details).toContainText(`Added by ${MAYA.name}`);
  await expect(details).toContainText(`Last changed by ${DANIEL.name}`);
  const timeline = page.getByRole("region", { name: "Timeline" }).getByRole("listitem");
  await expect(timeline.filter({ hasText: "Called about the shared deal" })).toContainText(`by ${DANIEL.name}`);
  await expect(timeline.filter({ hasText: "Moved from New to" })).toContainText(`by ${DANIEL.name}`);

  await page.goto("/");
  const recent = page.getByRole("region", { name: "Recent activity" }).getByRole("listitem");
  await expect(recent.filter({ hasText: "Called about the shared deal" })).toContainText(`by ${DANIEL.name}`);
});
