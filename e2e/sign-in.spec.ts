import type { Page } from "@playwright/test";
import { MAYA, SIGNED_OUT, apiGet, expect, test } from "./helpers";

test.use({ storageState: SIGNED_OUT });

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const signInButton = (page: Page) => page.getByRole("button", { name: "Sign in" });

test("signed out, every page shows the sign-in screen and nothing else", async ({ page }) => {
  for (const path of ["/", "/organizations", "/organizations/1", "/contacts", "/contacts/1", "/deals", "/deals/1", "/pipeline", "/nowhere"]) {
    await page.goto(path);
    await expect(heading(page, "Sign in")).toBeVisible();
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(page.locator("table, .card")).toHaveCount(0);
    expect(new URL(page.url()).pathname).toBe(path);
  }
});

test("a wrong password is refused, and one click with the details filled in signs in", async ({ page, consoleProblems }) => {
  const [deal] = await apiGet<{ id: number; name: string }[]>(page, "/deals");
  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByLabel("Email")).toHaveValue(MAYA.email);
  await page.getByLabel("Password").fill("wrong");
  await signInButton(page).click();
  await expect(page.getByRole("alert")).toHaveText("That email and password don't match an account. Check them and try again.");
  await expect(page.getByLabel("Email")).toHaveValue(MAYA.email);
  // The refusal itself is expected, and nothing else is.
  expect(consoleProblems.splice(0).filter((problem) => !problem.includes("401"))).toEqual([]);

  await page.reload();
  await signInButton(page).click();
  await expect(heading(page, deal.name)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(`/deals/${deal.id}`);

  await page.reload();
  await expect(heading(page, deal.name)).toBeVisible();
});

test("a token that stops working shows the sign-in screen with a message", async ({ page, consoleProblems }) => {
  await page.goto("/deals");
  await signInButton(page).click();
  await expect(heading(page, "Deals")).toBeVisible();
  await page.evaluate(() => localStorage.setItem("accountable-local-token", "no-longer-good"));
  await page.getByRole("link", { name: "Contacts" }).click();
  await expect(page.getByText("You've been signed out. Sign in again.")).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  expect(consoleProblems.splice(0).filter((problem) => !problem.includes("401"))).toEqual([]);

  await signInButton(page).click();
  await expect(heading(page, "Contacts")).toBeVisible();
});
