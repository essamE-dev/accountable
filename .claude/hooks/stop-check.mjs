// Stop hook: runs `npm run check:quick` when the agent finishes a turn. On a failure it
// blocks the stop once and hands the output back to fix. If the agent is already
// continuing because of this hook (stop_hook_active), it lets the stop through, so
// it can never loop.
import { spawnSync } from "node:child_process";

const MAX_OUTPUT = 12_000; // the end of the output, where the failures and summary are
const COLOUR_CODES = /\x1b\[[0-9;]*m/g;

const input = JSON.parse(
  await new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk)).on("end", () => resolve(data || "{}"));
  }),
);

if (input.stop_hook_active) process.exit(0);

const run = spawnSync("npm run check:quick 2>&1", {
  // The project root, not the session's working folder: check:quick only exists at the root,
  // and the session may have moved into frontend/ or backend/.
  cwd: process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd(),
  shell: true,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (run.status === 0) process.exit(0);

const output = `${run.stdout ?? ""}${run.error ? run.error.message : ""}`.replace(COLOUR_CODES, "");
console.log(
  JSON.stringify({
    decision: "block",
    reason: `npm run check:quick failed. Fix what it found, then finish (this hook won't block again this time).\n\n${output.slice(-MAX_OUTPUT)}`,
  }),
);
