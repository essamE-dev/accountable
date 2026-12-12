// PreToolUse hook: refuses any change to .env (or .env.local and the like),
// whether through a file tool or a shell command. .env.example is allowed.
import { basename } from "node:path";

const input = JSON.parse(
  await new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk)).on("end", () => resolve(data));
  }),
);

const isEnvFile = (path) =>
  /^\.env(\..+)?$/.test(basename(path)) && basename(path) !== ".env.example";

// A shell command that names an env file and could write to it.
const ENV_IN_COMMAND = /(^|[\s"'=/])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s"';|&)])/;
const WRITES =
  /(>|\btee\b|\bsed\s+(-\w*\s+)*-i|\bperl\s+-\w*i|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\bdd\b|\bln\b|\bchmod\b|\btouch\b)/;

const { tool_name: tool, tool_input: args = {} } = input;
const blocked =
  tool === "Bash"
    ? ENV_IN_COMMAND.test(args.command ?? "") && WRITES.test(args.command ?? "")
    : isEnvFile(args.file_path ?? args.notebook_path ?? "");

if (blocked) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          ".env holds local secrets and is off limits to the agent. Ask the user to change it themselves.",
      },
    }),
  );
}
