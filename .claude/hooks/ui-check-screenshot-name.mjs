// PreToolUse hook for the ui-check subagent: screenshots may only be saved under a plain file
// name, which the Playwright MCP server writes into .playwright-mcp/. A name with a folder in it
// (/, \ or ..) is refused, and the reason goes back to the agent so it can retry with a plain name.

const input = JSON.parse(
  await new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk)).on("end", () => resolve(data || "{}"));
  }),
);

const filename = input.tool_input?.filename;

if (typeof filename === "string" && /[/\\]|\.\./.test(filename)) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          `Screenshot name "${filename}" contains a path. Pass a plain file name such as ` +
          "dashboard-light.png; the Playwright MCP server saves it in .playwright-mcp/.",
      },
    }),
  );
}
