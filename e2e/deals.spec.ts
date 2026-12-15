import { apiGet, drawer, expect, firstColumn, test } from "./helpers";

type ApiDeal = { id: number; name: string; is_late: boolean; stage: string };

test("late deals show a Late badge in the table", async ({ page }) => {
  const deals = await apiGet<ApiDeal[]>(page, "/deals");
  const late = deals.filter((d) => d.is_late);
  expect(late.length).toBeGreaterThanOrEqual(3);
  await page.goto("/deals");
  await expect(page.getByText("43 deals")).toBeVisible();
  for (const deal of late) {
    await expect(page.getByRole("row", { name: new RegExp(deal.name) })).toContainText("Late");
  }
  await expect(page.locator("tbody .badge.late")).toHaveCount(late.length);
});

test("add, search, sort, edit and delete a deal, and changes survive a reload", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  const add = drawer(page, "Add deal");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add.getByText("Enter a name")).toBeVisible();
  await expect(add.getByText("Pick a close date")).toBeVisible();
  await add.getByLabel("Name").fill("Zeppelin rollout");
  await add.getByLabel("Organization").selectOption({ label: "Kestrel Software" });
  await add.getByLabel("Main contact").selectOption({ index: 1 });
  await add.getByLabel("Stage").selectOption({ label: "Proposal" });
  await expect(add.getByLabel("Probability")).toHaveValue("50");
  await add.getByLabel("Value (£)").fill("15000");
  await add.getByLabel("Close date").fill("2030-06-30");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add).toBeHidden();
  await expect(page.getByText("44 deals")).toBeVisible();

  await page.getByRole("searchbox").fill("zeppelin");
  const row = page.getByRole("row", { name: /Zeppelin rollout/ });
  await expect(row).toContainText("Kestrel Software");
  await expect(row).toContainText("Proposal");
  await expect(row).toContainText("£15,000");
  await expect(row).toContainText("50%");
  await expect(row).toContainText("30 Jun 2030");
  await page.getByRole("searchbox").fill("");

  await page.getByRole("button", { name: "Value" }).click();
  await page.getByRole("button", { name: "Value" }).click();
  const values = await page.locator("tbody tr td:nth-child(5)").allInnerTexts();
  const numbers = values.map((v) => Number(v.replace(/[$,]/g, "")));
  expect(numbers).toEqual([...numbers].sort((a, b) => b - a));
  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0] <= (await firstColumn(page))[1]).toBe(true);

  await page.getByRole("button", { name: "Edit Zeppelin rollout" }).click();
  const edit = drawer(page, "Edit deal");
  await edit.getByLabel("Probability").fill("65");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await page.reload();
  await expect(page.getByRole("row", { name: /Zeppelin rollout/ })).toContainText("65%");

  await page.getByRole("button", { name: "Delete Zeppelin rollout" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete deal" });
  await expect(dialog).toContainText("Delete Zeppelin rollout? Nothing else is linked to this deal.");
  await dialog.getByRole("button", { name: "Delete deal" }).click();
  await page.reload();
  await expect(page.getByText("43 deals")).toBeVisible();
});

test("the delete dialog says what happens to a deal's activities", async ({ page }) => {
  const deals = await apiGet<ApiDeal[]>(page, "/deals");
  const moved = deals.find((d) => d.stage === "won")!;
  const impact = await apiGet<{ stage_changes: number }>(page, `/deals/${moved.id}/delete-impact`);
  await page.goto("/deals");
  await page.getByRole("button", { name: `Delete ${moved.name}` }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete deal" });
  await expect(dialog).toContainText(`Its ${impact.stage_changes} stage changes`);
  await expect(dialog).toContainText("will be deleted.");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});
