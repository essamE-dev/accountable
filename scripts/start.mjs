// Builds the frontend and runs the app the way Render does, against Supabase (spec CMD-4).
// It works on the team's real data.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const SETTINGS_FILE = ".env";
const DEFAULT_PORT = "8080";

if (existsSync(SETTINGS_FILE)) process.loadEnvFile(SETTINGS_FILE);
// This command is never local mode, whatever the shell or the file says.
delete process.env.ACCOUNTABLE_MODE;

const build = spawnSync("npm run build -w frontend", { stdio: "inherit", shell: true });
if (build.status !== 0) process.exit(build.status ?? 1);

const port = process.env.PORT || DEFAULT_PORT;
console.log(`\nAccountable will be at http://localhost:${port}, on the team's real data.\n`);
const server = spawn(
  "uv",
  ["run", "uvicorn", "backend.app.main:create_app", "--factory", "--port", port],
  { stdio: "inherit" },
);
// Ctrl+C reaches the server as well. Wait for it to finish tidying up.
process.on("SIGINT", () => {});
process.on("SIGTERM", () => server.kill("SIGTERM"));
server.on("exit", (code) => process.exit(code ?? 1));
