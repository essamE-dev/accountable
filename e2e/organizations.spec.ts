import { type ApiOrganization, apiGet, drawer, expect, firstColumn, test } from "./helpers";

test("add, search, sort, edit and delete an organization, and changes survive a reload", async ({ page }) => {
  await page.goto("/organizations");
  await expect(page.getByText("15 organizations")).toBeVisible();

  await page.getByRole("button", { name: "Add organization" }).click();
  const add = drawer(page, "Add organization");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add.getByText("Enter a name")).toBeVisible();
  await add.getByLabel("Name").fill("Zenith Labs");
  await add.getByLabel("Website").fill("not a website");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add.getByText("Enter a web address, like acme.com")).toBeVisible();
  await add.getByLabel("Website").fill("zenithlabs.com");
  await add.getByLabel("Industry").fill("Software");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add).toBeHidden();
  await expect(page.getByText("16 organizations")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search organizations" }).fill("zenith");
  await expect(page.getByText("1 organization", { exact: true })).toBeVisible();
  await expect(page.getByRole("row", { name: /Zenith Labs/ })).toContainText("https://zenithlabs.com");
  await page.getByRole("searchbox", { name: "Search organizations" }).fill("");

  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0]).toBe("Atlas Freight");
  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0]).toBe("Zenith Labs");

  await page.getByRole("button", { name: "Edit Zenith Labs" }).click();
  const edit = drawer(page, "Edit organization");
  await expect(edit.getByLabel("Website")).toHaveValue("https://zenithlabs.com");
  await edit.getByLabel("Name").fill("Zenith Group");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await page.reload();
  await expect(page.getByRole("row", { name: /Zenith Group/ })).toBeVisible();

  await page.getByRole("button", { name: "Delete Zenith Group" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete organization" });
  await expect(dialog).toContainText("Delete Zenith Group? It has no contacts or deals.");
  await dialog.getByRole("button", { name: "Delete organization" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("15 organizations")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("row", { name: /Zenith Group/ })).toHaveCount(0);
});

test("deleting an organization keeps its contacts and deals, with no organization", async ({ page }) => {
  const orgs = await apiGet<ApiOrganization[]>(page, "/organizations");
  const atlas = orgs.find((o) => o.name === "Atlas Freight")!;
  const detail = await apiGet<{ contacts: { name: string }[]; deals: { name: string }[] }>(
    page,
    `/organizations/${atlas.id}`,
  );
  expect(detail.contacts.length).toBeGreaterThan(0);

  await page.goto("/organizations");
  await page.getByRole("button", { name: "Delete Atlas Freight" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete organization" });
  await expect(dialog).toContainText(`Delete Atlas Freight? Its ${atlas.contact_count} contact`);
  await expect(dialog).toContainText("will be kept, with no organization.");
  await dialog.getByRole("button", { name: "Delete organization" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await page.getByRole("searchbox").fill(detail.contacts[0].name);
  await expect(page.getByRole("row", { name: new RegExp(detail.contacts[0].name) })).toContainText("No organization");

  if (detail.deals.length) {
    await page.getByRole("link", { name: "Deals", exact: true }).click();
    await page.getByRole("searchbox").fill(detail.deals[0].name);
    await expect(page.getByRole("row", { name: new RegExp(detail.deals[0].name) })).toContainText("No organization");
  }
});
