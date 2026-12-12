import { drawer, expect, firstColumn, test } from "./helpers";

test("status chips show counts and filter the table", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.getByText("40 contacts")).toBeVisible();
  await expect(page.getByRole("button", { name: "All 40" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Leads 15" }).click();
  await expect(page.getByText("15 contacts")).toBeVisible();
  for (const status of await page.locator("tbody tr td:nth-child(6)").allInnerTexts()) expect(status).toBe("Lead");
  await page.getByRole("button", { name: "Customers 15" }).click();
  await expect(page.getByText("15 contacts")).toBeVisible();
  await page.getByRole("button", { name: "Qualified 10" }).click();
  await expect(page.getByText("10 contacts")).toBeVisible();
});

test("add a lead and a customer, search, sort, edit and delete a contact", async ({ page }) => {
  await page.goto("/contacts");
  for (const [name, status] of [
    ["Avery Lead", "Lead"],
    ["Blake Customer", "Customer"],
  ]) {
    await page.getByRole("button", { name: "Add contact" }).click();
    const add = drawer(page, "Add contact");
    await add.getByLabel("Name").fill(name);
    await add.getByLabel("Email").fill("not-an-email");
    await add.getByRole("button", { name: "Save" }).click();
    await expect(add.getByText("Enter an email address, like name@company.com")).toBeVisible();
    await expect(add.getByText("Pick an organization")).toHaveCount(2); // the placeholder option and the message
    await add.getByLabel("Email").fill(`${name.split(" ")[0].toLowerCase()}@example.com`);
    await add.getByLabel("Organization").selectOption({ label: "Kestrel Software" });
    await add.getByLabel("Status").selectOption({ label: status });
    await add.getByRole("button", { name: "Save" }).click();
    await expect(add).toBeHidden();
  }
  await expect(page.getByText("42 contacts")).toBeVisible();
  await expect(page.getByRole("button", { name: "Leads 16" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Customers 16" })).toBeVisible();

  await page.getByRole("searchbox").fill("avery");
  await expect(page.getByRole("row", { name: /Avery Lead/ })).toContainText("Kestrel Software");
  await page.getByRole("searchbox").fill("");

  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0]).toBe("Aisha Bello");
  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0]).toBe("Zara Khan");

  await page.getByRole("button", { name: "Edit Avery Lead" }).click();
  const edit = drawer(page, "Edit contact");
  await edit.getByLabel("Status").selectOption({ label: "Qualified" });
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await page.reload();
  await expect(page.getByRole("row", { name: /Avery Lead/ })).toContainText("Qualified");

  await page.getByRole("button", { name: "Delete Avery Lead" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete contact" });
  await expect(dialog).toContainText("Delete Avery Lead? Nothing else is linked to this contact.");
  await dialog.getByRole("button", { name: "Delete contact" }).click();
  await page.reload();
  await expect(page.getByText("41 contacts")).toBeVisible();
  await expect(page.getByRole("row", { name: /Avery Lead/ })).toHaveCount(0);
});
