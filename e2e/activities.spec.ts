import type { Page } from "@playwright/test";
import { apiGet, drawer, expect, test } from "./helpers";

type Deal = { id: number; name: string; stage: string; contact_name: string | null; organization_name: string | null };

function localDate(daysFromToday: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function openOpenDeal(page: Page) {
  const deals = await apiGet<Deal[]>(page, "/deals");
  const deal = deals.find((d) => d.stage === "qualified" && d.contact_name && d.organization_name)!;
  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("heading", { level: 1, name: deal.name })).toBeVisible();
  return deal;
}

test("log a call with a follow-up on a deal naming a contact; it shows in both timelines", async ({ page }) => {
  const deal = await openOpenDeal(page);
  await page.getByRole("button", { name: "Log activity" }).click();
  const form = drawer(page, "Log activity");
  await form.getByRole("radio", { name: "Call" }).check();
  await form.getByLabel("Description").fill("Called about the rollout plan");
  await form.getByLabel("Contact").selectOption({ label: deal.contact_name! });
  await form.getByLabel("Follow-up date (optional)").fill(localDate(3));
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();

  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByRole("listitem").first()).toContainText("Called about the rollout plan");
  await expect(timeline.getByRole("listitem").first()).toContainText(deal.contact_name!);

  await timeline.getByRole("listitem").first().getByRole("link", { name: deal.contact_name! }).click();
  await expect(page.getByRole("heading", { level: 1, name: deal.contact_name! })).toBeVisible();
  const contactTimeline = page.getByRole("region", { name: "Timeline" });
  await expect(contactTimeline.getByRole("listitem").first()).toContainText("Called about the rollout plan");

  await contactTimeline.getByRole("listitem").first().getByRole("checkbox").check();
  await expect(contactTimeline.getByRole("listitem").first()).toContainText("done");
  await page.reload();
  await expect(page.getByRole("region", { name: "Timeline" }).getByRole("listitem").first().getByRole("checkbox")).toBeChecked();
});

test("a stage change appears in the deal's timeline", async ({ page }) => {
  await openOpenDeal(page);
  await page.getByRole("button", { name: "Edit deal" }).click();
  const form = drawer(page, "Edit deal");
  await form.getByLabel("Stage").selectOption({ label: "Proposal" });
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByRole("listitem").first()).toContainText("Moved from Qualified to Proposal");
  await expect(timeline.getByRole("listitem").first().getByRole("button")).toHaveCount(0);
});

test("edit and delete an activity", async ({ page }) => {
  await openOpenDeal(page);
  await page.getByRole("button", { name: "Log activity" }).click();
  const form = drawer(page, "Log activity");
  await form.getByLabel("Description").fill("First draft note");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();

  const timeline = page.getByRole("region", { name: "Timeline" });
  const item = timeline.getByRole("listitem").filter({ hasText: "First draft note" });
  await item.getByRole("button", { name: "Edit activity" }).click();
  const edit = drawer(page, "Edit activity");
  await edit.getByRole("radio", { name: "Email" }).check();
  await edit.getByLabel("Description").fill("Sent the revised scope");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await page.reload();
  const edited = page.getByRole("region", { name: "Timeline" }).getByRole("listitem").filter({ hasText: "Sent the revised scope" });
  await expect(edited).toHaveCount(1);

  await edited.getByRole("button", { name: "Delete activity" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete activity" });
  await expect(dialog).toContainText("Delete this activity? This can't be undone.");
  await dialog.getByRole("button", { name: "Delete activity" }).click();
  await expect(page.getByRole("region", { name: "Timeline" }).getByText("Sent the revised scope")).toHaveCount(0);
});

test("a follow-up shows on the dashboard as upcoming and leaves it when ticked done", async ({ page }) => {
  await openOpenDeal(page);
  await page.getByRole("button", { name: "Log activity" }).click();
  const form = drawer(page, "Log activity");
  await form.getByLabel("Description").fill("Confirm the go-live date");
  await form.getByLabel("Follow-up date (optional)").fill(localDate(5));
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();

  await page.getByRole("link", { name: "Dashboard" }).click();
  const followUps = page.getByRole("region", { name: "Follow-ups" });
  const item = followUps.getByRole("listitem").filter({ hasText: "Confirm the go-live date" });
  await expect(item).toBeVisible();
  await expect(item).not.toContainText("Overdue");
  await item.getByRole("checkbox", { name: /Done/ }).check();
  await expect(followUps.getByText("Confirm the go-live date")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Follow-ups" }).getByText("Confirm the go-live date")).toHaveCount(0);
});

test("a stage change appears in the dashboard's recent activity", async ({ page }) => {
  const deal = await openOpenDeal(page);
  await page.getByRole("button", { name: "Edit deal" }).click();
  const form = drawer(page, "Edit deal");
  await form.getByLabel("Stage").selectOption({ label: "Proposal" });
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await page.getByRole("link", { name: "Dashboard" }).click();
  const first = page.getByRole("region", { name: "Recent activity" }).getByRole("listitem").first();
  await expect(first).toContainText("Moved from Qualified to Proposal");
  await expect(first.getByRole("link", { name: deal.name })).toBeVisible();
});
