import { DANIEL, MAYA, expect, openUserMenu, test } from "./helpers";

test("the menu opens, moves and closes from the keyboard", async ({ page }) => {
  await page.goto("/contacts");
  const button = page.getByRole("button", { name: `Your menu, ${MAYA.name}` });
  await expect(button).toHaveText("MT");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "Light" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitemradio", { name: "Dark" })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("signing out and in as someone else shows none of the first person's details", async ({ page }) => {
  await page.goto("/deals");
  const banner = page.getByRole("banner");
  await openUserMenu(page);
  await expect(banner.getByText(MAYA.email)).toBeVisible();
  await page.getByRole("menuitem", { name: "Sign out" }).click();

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.locator("table")).toHaveCount(0);
  await expect(page.getByText("You've been signed out")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("accountable-local-token"))).toBeNull();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await page.getByLabel("Email").fill(DANIEL.email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Deals" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Your menu/ })).toHaveText("DO");
  await openUserMenu(page);
  await expect(banner.getByText(DANIEL.name, { exact: true })).toBeVisible();
  await expect(banner).not.toContainText(MAYA.name);
  await expect(banner).not.toContainText(MAYA.email);
});

test("signing out in one tab signs out the others", async ({ page, context }) => {
  await page.goto("/deals");
  const other = await context.newPage();
  await other.goto("/contacts");
  await expect(other.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
  await (await openUserMenu(page)).getByRole("menuitem", { name: "Sign out" }).click();
  await expect(other.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
