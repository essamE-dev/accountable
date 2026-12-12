// Fails if a colour value appears in frontend/src outside tokens.css (spec VD-4),
// so dark mode never needs an override scattered through the code.
// Tests are left out: they may name colours to check them.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "frontend", "src");
const TOKENS = path.join(root, "shared", "styles", "tokens.css");
const TEST_FOLDER = path.join(root, "test");
const SOURCE = /\.(css|ts|tsx|js|jsx|html)$/;
const TEST_FILE = /\.test\.(ts|tsx|js|jsx)$/;
// Hex colours (#abc, #abcd, #aabbcc, #aabbccdd) and colour functions.
const COLOUR = /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?)\(/gi;

function sourceFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return full === TEST_FOLDER ? [] : sourceFiles(full);
    const checked = SOURCE.test(entry.name) && !TEST_FILE.test(entry.name) && full !== TOKENS;
    return checked ? [full] : [];
  });
}

const problems = sourceFiles(root).flatMap((file) =>
  readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line, index) =>
      [...line.matchAll(COLOUR)].map(
        (match) => `${path.relative(process.cwd(), file)}:${index + 1}  ${match[0]}`,
      ),
    ),
);

if (problems.length) {
  console.error("Colours belong in frontend/src/shared/styles/tokens.css. Use a token instead:");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("No colours outside tokens.css.");
