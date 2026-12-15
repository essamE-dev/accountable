// Runs a command in local mode: sample data, made-up teammates and no Supabase (spec C13).
// A script, because setting a variable inside an npm command doesn't work on Windows.
import { spawn } from "node:child_process";

const COMMANDS = {
  dev:
    "concurrently -n api,web -c cyan,green " +
    '"uv run uvicorn backend.app.main:create_app --factory --port 8000 --reload --reload-dir backend" ' +
    '"npm run dev -w frontend"',
  seed: "uv run python -m backend.app.seed",
};

const command = COMMANDS[process.argv[2]];
if (!command) {
  console.error(`Usage: node scripts/local.mjs ${Object.keys(COMMANDS).join("|")}`);
  process.exit(1);
}

const child = spawn(command, {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, ACCOUNTABLE_MODE: "local" },
});
// Ctrl+C reaches the command as well. Wait for it to finish tidying up.
process.on("SIGINT", () => {});
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("exit", (code) => process.exit(code ?? 1));
