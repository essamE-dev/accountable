import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { MAYA, ROOT, TEST_DB, expect, signedInHeaders, test, tokenFor } from "./helpers";

const PORT = 8002;
const BASE = `http://127.0.0.1:${PORT}/api`;

function startBackend(): ChildProcess {
  return spawn("uv", ["run", "uvicorn", "backend.app.main:create_app", "--factory", "--port", String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_MODE: "local", ACCOUNTABLE_DB: TEST_DB },
    stdio: "ignore",
  });
}

async function waitForHealth() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${BASE}/health`)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error("backend did not start");
}

async function stopBackend(server: ChildProcess) {
  if (server.exitCode !== null) return;
  const exited = new Promise((resolve) => server.once("exit", resolve));
  // uv passes SIGTERM on to uvicorn on Mac and Linux. On Windows, end the whole process tree.
  if (process.platform === "win32") execFileSync("taskkill", ["/pid", String(server.pid), "/T", "/F"]);
  else server.kill("SIGTERM");
  await exited;
}

test("changes survive a backend restart", async () => {
  let server = startBackend();
  try {
    await waitForHealth();
    const headers = { Authorization: `Bearer ${await tokenFor(MAYA.email, BASE)}` };
    const created = await fetch(`${BASE}/organizations`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ name: "Survives Restart Ltd" }),
    });
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };

    await stopBackend(server);
    server = startBackend();
    await waitForHealth();

    // The token from before the restart still works, so nobody is signed out by one.
    const again = await fetch(`${BASE}/organizations/${id}`, { headers });
    expect(again.ok).toBe(true);
    expect(((await again.json()) as { name: string }).name).toBe("Survives Restart Ltd");
  } finally {
    await stopBackend(server);
  }
});

test("npm run seed brings back the sample data", async ({ page }) => {
  const headers = await signedInHeaders();
  const created = await page.request.post("/api/organizations", { headers, data: { name: "Gone After Seed Ltd" } });
  expect(created.status()).toBe(201);
  const firstDeal = (await (await page.request.get("/api/deals", { headers })).json())[0] as { id: number };
  expect((await page.request.delete(`/api/deals/${firstDeal.id}`, { headers })).ok()).toBe(true);

  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const output = execFileSync(npm, ["run", "seed"], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: TEST_DB },
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  expect(output).toContain("15 organizations");

  const count = async (path: string) => ((await (await page.request.get(`/api${path}`, { headers })).json()) as unknown[]).length;
  expect(await count("/organizations")).toBe(15);
  expect(await count("/contacts")).toBe(40);
  expect(await count("/deals")).toBe(43);
  await page.goto("/organizations");
  await page.getByRole("searchbox").fill("Gone After Seed");
  await expect(page.getByText("No organizations match")).toBeVisible();
});
