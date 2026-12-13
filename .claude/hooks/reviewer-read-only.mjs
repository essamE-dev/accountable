// PreToolUse hook for the reviewer subagent: lets through only shell commands that read.
// Every command in a pipe or chain must be on the allowlist below. Redirecting output to a
// file, command substitution and subshells are refused. On a refusal the reason goes back
// to the agent, so it can try a read-only way instead.

const input = JSON.parse(
  await new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk)).on("end", () => resolve(data || "{}"));
  }),
);

const GIT_READS = new Set([
  "diff",
  "log",
  "show",
  "status",
  "merge-base",
  "rev-parse",
  "ls-files",
  "blame",
]);
const GIT_BRANCH_FLAGS = new Set([
  "--show-current",
  "--list",
  "-a",
  "--all",
  "-r",
  "--remotes",
  "-v",
  "-vv",
]);
const READS = new Set([
  "grep",
  "rg",
  "ls",
  "cat",
  "head",
  "tail",
  "wc",
  "pwd",
  "cd",
  "echo",
  "find",
]);
const FIND_WRITES = /^-(delete|exec|execdir|ok|okdir|fprint|fprint0|fprintf|fls)$/;

// Splits a command into its commands (separated by |, ||, &&, ;, & or a newline), each a
// list of words, honouring quotes. Returns { error } for anything that could write or run
// a hidden command.
function parse(command) {
  const commands = [[]];
  let word = "";
  let inWord = false;
  let quote = null;
  const endWord = () => {
    if (inWord) commands.at(-1).push(word);
    word = "";
    inWord = false;
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (quote === '"' && (c === "`" || (c === "$" && command[i + 1] === "(")))
        return { error: "command substitution" };
      else word += c;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      inWord = true;
    } else if (c === "\\" && i + 1 < command.length) {
      word += command[++i];
      inWord = true;
    } else if (c === "`" || (c === "$" && command[i + 1] === "(")) {
      return { error: "command substitution" };
    } else if (c === "(" || c === ")" || c === "{" || c === "}") {
      return { error: "subshells and groups" };
    } else if (c === ">") {
      // Only throwing output away, or merging stderr into stdout, is allowed.
      const rest = command.slice(i);
      const target =
        rest.match(/^>\s*\/dev\/null(?=$|[\s;|&])/) ?? rest.match(/^>&[12](?=$|[\s;|&])/);
      const fd = inWord ? word : "";
      if (!target || !["", "1", "2"].includes(fd)) return { error: "redirecting output to a file" };
      word = "";
      inWord = false;
      i += target[0].length - 1;
    } else if (c === "<" && command[i + 1] === "<") {
      return { error: "here-documents" };
    } else if (c === "|" || c === ";" || c === "&" || c === "\n") {
      endWord();
      if (command[i + 1] === c) i++;
      commands.push([]);
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      word += c;
      inWord = true;
    }
  }
  if (quote) return { error: "an unclosed quote" };
  endWord();
  return { commands: commands.filter((words) => words.length > 0) };
}

// Why one command is refused, or null when it only reads.
function refusal([name, ...args]) {
  if (name === "git") {
    let rest = args;
    if (rest[0] === "--no-pager") rest = rest.slice(1);
    if (rest[0] === "-C") rest = rest.slice(2);
    const [sub, ...subArgs] = rest;
    if (
      rest.some(
        (arg) => arg === "-c" || arg.startsWith("--output") || arg.startsWith("--exec-path"),
      )
    )
      return `git ${sub ?? ""} with that option can write or run commands`;
    if (sub === "branch")
      return subArgs.every((arg) => GIT_BRANCH_FLAGS.has(arg))
        ? null
        : `git branch is allowed only with ${[...GIT_BRANCH_FLAGS].join(", ")}`;
    return GIT_READS.has(sub) ? null : `git ${sub ?? ""} isn't a read-only git command`;
  }
  if (name === "find") {
    const bad = args.find((arg) => FIND_WRITES.test(arg));
    return bad ? `find ${bad} can change files or run commands` : null;
  }
  if (name === "rg" && args.some((arg) => arg.startsWith("--pre"))) return "rg --pre runs commands";
  return READS.has(name) ? null : `${name} isn't on the reviewer's read-only list`;
}

const command = input.tool_input?.command ?? "";
const { commands, error } = parse(command);
const reason = error ? `${error} isn't allowed` : commands.map(refusal).find((why) => why !== null);

if (reason) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          `The reviewer is read-only: ${reason}. Allowed: git ${[...GIT_READS].join(", ")}, ` +
          `git branch --show-current, and ${[...READS].join(", ")}, chained with pipes. ` +
          "Use Read, Grep or Glob for files. If you can't check something without writing, " +
          "say so in the report instead.",
      },
    }),
  );
}
