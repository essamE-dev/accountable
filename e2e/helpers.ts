import { execFileSync } from "node:child_process";
import path from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

export const ROOT = path.resolve(__dirname, "..");
export const TEST_DB = path.join(ROOT, "e2e", ".data", "test.db");

/** Empty and refill the test database with the sample data, without deleting the file. */
export function resetSampleData() {
  execFileSync("uv", ["run", "python", "-m", "backend.app.seed"], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_MODE: "local", ACCOUNTABLE_DB: TEST_DB },
    stdio: "pipe",
  });
}

const API = "http://127.0.0.1:8001/api";

// The sample teammates (backend/app/seed/names.py).
export const MAYA = { name: "Maya Torres", email: "maya.torres@example.com" };
export const DANIEL = { name: "Daniel Osei", email: "daniel.osei@example.com" };

/** For test.use in specs that start at the sign-in screen. */
export const SIGNED_OUT = { cookies: [], origins: [] };

const tokens = new Map<string, string>();

/** Signs a teammate in through an API, once for each, and returns their token. */
export async function tokenFor(email = MAYA.email, api = API): Promise<string> {
  const key = `${api} ${email}`;
  if (!tokens.has(key)) {
    const { password } = (await (await fetch(`${api}/config`)).json()) as { password: string };
    const reply = await fetch(`${api}/local-sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    tokens.set(key, ((await reply.json()) as { token: string }).token);
  }
  return tokens.get(key)!;
}

/**
 * The header for the tests' own API calls. The pages never get it from here, so a page that
 * forgot to send its token would still fail.
 */
export async function signedInHeaders() {
  return { Authorization: `Bearer ${await tokenFor()}` };
}

/** What a browser keeps once this teammate has signed in. */
export async function browserSignedInAs(email: string) {
  const token = { name: "accountable-local-token", value: await tokenFor(email) };
  return { cookies: [], origins: [{ origin: "http://localhost:5174", localStorage: [token] }] };
}

/** Every test starts signed in as Maya Torres, from fresh sample data and fails if the page logs a console error or warning. */
export const test = base.extend<{ consoleProblems: string[] }>({
  storageState: async ({}, use) => use(await browserSignedInAs(MAYA.email)),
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
  const response = await page.request.get(`/api${url}`, { headers: await signedInHeaders() });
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

/** Opens the menu under the initials button. */
export async function openUserMenu(page: Page) {
  await page.getByRole("button", { name: /^Your menu/ }).click();
  return page.getByRole("menu", { name: "Your menu" });
}
