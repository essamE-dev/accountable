import { defineConfig } from "@playwright/test";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const testDb = path.join(root, "e2e", ".data", "test.db");

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // The HTML report (with traces of failed tests) is for looking into a failed local run.
  reporter: [
    ["list"],
    ["html", { outputFolder: path.join(root, "playwright-report"), open: "never" }],
  ],
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:5174",
    channel: "chrome",
    viewport: { width: 1280, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "uv run uvicorn backend.app.main:create_app --factory --port 8001",
      cwd: root,
      url: "http://127.0.0.1:8001/api/health",
      env: { ACCOUNTABLE_MODE: "local", ACCOUNTABLE_DB: testDb },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // --bypass-lock: Vite 8 refuses a second dev server per project, and tests must run beside `npm run dev`.
      command: "npm run dev -w frontend -- --bypass-lock",
      cwd: root,
      url: "http://localhost:5174",
      env: { ACCOUNTABLE_API_PORT: "8001", ACCOUNTABLE_WEB_PORT: "5174" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
