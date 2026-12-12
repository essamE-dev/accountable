// Runs every check, keeps going after a failure so one run shows everything,
// then exits non-zero if any check failed.
// `--quick` leaves out the end-to-end tests.
import { spawnSync } from "node:child_process";

const quick = process.argv.includes("--quick");

const checks = [
  ["Prettier (frontend)", "npx prettier --check frontend"],
  ["ESLint (frontend)", "npx eslint --max-warnings 0 frontend"],
  ["tsc (frontend)", "npm run typecheck -w frontend"],
  ["Colours only in tokens.css (frontend)", "node scripts/check-colours.mjs"],
  ["ruff format (backend)", "uv run ruff format --check backend"],
  ["ruff check (backend)", "uv run ruff check backend"],
  ["ty (backend)", "uv run ty check"],
  ["gitleaks (git history)", "gitleaks git --redact --no-banner"],
  ["gitleaks (files)", "gitleaks dir . --redact --no-banner"],
  ...(quick
    ? [
        ["Backend unit tests, 80% coverage", "npm run test:backend"],
        ["Frontend unit tests, 80% coverage", "npm run test:frontend"],
      ]
    : [["npm test: unit tests with 80% coverage, then end-to-end", "npm test"]]),
];

const results = checks.map(([name, command]) => {
  console.log(`\n━━ ${name}\n$ ${command}`);
  const { status, error } = spawnSync(command, { stdio: "inherit", shell: true });
  if (error) console.error(error.message);
  return { name, passed: status === 0 };
});

console.log("\n━━ Summary");
for (const { name, passed } of results) console.log(`${passed ? "✔ pass" : "✘ FAIL"}  ${name}`);

const failed = results.filter((result) => !result.passed).length;
console.log(failed ? `\n${failed} of ${results.length} checks failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
