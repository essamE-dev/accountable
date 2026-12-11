import { execFileSync } from "node:child_process";
import path from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

export const ROOT = path.resolve(__dirname, "..");
export const TEST_DB = path.join(ROOT, "e2e", ".data", "test.db");

/** Empty and refill the test database with the sample data, without deleting the file. */
export function resetSampleData() {
  execFileSync("uv", ["run", "python", "-m", "backend.app.seed"], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: TEST_DB },
    stdio: "pipe",
  });
}

/** Every test starts from fresh sample data and fails if the page logs a console error or warning. */
export const test = base.extend<{ consoleProblems: string[] }>({
  consoleProblems: [
    async ({ page }, use) => {
      resetSampleData();
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") {
          problems.push(`${message.type()}: ${message.text()}`);
        }
      });
      page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
      page.on("response", (response) => {
        if (response.status() >= 400) problems.push(`http ${response.status()}: ${response.url()}`);
      });
      await use(problems);
      expect(problems, "console errors or warnings").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export type ApiOrganization = { id: number; name: string; contact_count: number; deal_count: number };

export async function apiGet<T>(page: Page, url: string): Promise<T> {
  const response = await page.request.get(`/api${url}`);
  expect(response.ok()).toBe(true);
  return (await response.json()) as T;
}

/** The text of the first cell of each body row in the page's table. */
export async function firstColumn(page: Page): Promise<string[]> {
  return page.locator("table.data-table tbody tr td:first-child").allInnerTexts();
}

export function drawer(page: Page, title: string) {
  return page.getByRole("dialog", { name: title });
}
