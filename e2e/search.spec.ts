import type { Page } from "@playwright/test";
import { apiGet, expect, test } from "./helpers";

type Named = { id: number; name: string };

const box = (page: Page) => page.getByRole("combobox", { name: "Search organizations, contacts and deals" });

/** The middle of a name, with the case of every other letter swapped. */
function partInMixedCase(name: string) {
  return [...name.slice(1)].map((letter, i) => (i % 2 ? letter.toLowerCase() : letter.toUpperCase())).join("");
}

for (const kind of ["organizations", "contacts", "deals"]) {
  test(`one of the ${kind} is found by part of its name and opened from the keyboard`, async ({ page }) => {
    const record = (await apiGet<Named[]>(page, `/${kind}`))[0];
    await page.goto("/pipeline");
    await box(page).fill(partInMixedCase(record.name));
    const result = page.locator(`[role="option"][id$="/${kind}/${record.id}"]`);
    await expect(result).toBeVisible();
    for (let presses = 0; (await result.getAttribute("aria-selected")) !== "true"; presses++) {
      expect(presses, "presses of the down arrow").toBeLessThan(15);
      await page.keyboard.press("ArrowDown");
    }
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: record.name })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(`/${kind}/${record.id}`);
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(box(page)).toHaveValue("");
  });
}

test("says when nothing matches, and Escape keeps the text", async ({ page }) => {
  await page.goto("/contacts");
  await box(page).fill("zzqx");
  await expect(page.getByText("No organizations, contacts or deals match 'zzqx'")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("No organizations, contacts or deals match 'zzqx'")).toBeHidden();
  await expect(box(page)).toHaveValue("zzqx");
});

test("the results open over the page, and the bar stays in view", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Recent activity" })).toBeVisible();
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await box(page).fill("a");
  const last = page.getByRole("option").last();
  await expect(last).toBeAttached();
  await page.keyboard.press("ArrowUp"); // round to the last result, which has to scroll into view
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expect(last).toBeInViewport({ ratio: 0.95 }); // scrolling rounds to whole pixels
  // The mouse is resting over the list, which mustn't take the highlight as the list moves.
  await page.waitForTimeout(300);
  await expect(last).toHaveAttribute("aria-selected", "true");
  await last.click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
});
