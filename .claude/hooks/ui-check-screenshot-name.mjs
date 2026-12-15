// PreToolUse hook for the ui-check subagent: screenshots may only be saved straight into
// .playwright-mcp/, which git ignores. The Playwright MCP server puts a plain name in the repo
// root, so the folder has to be in the name. Any other name is refused, and the reason goes back
// to the agent so it can retry. No name at all is fine: the server then uses .playwright-mcp/.

const input = JSON.parse(
  await new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk)).on("end", () => resolve(data || "{}"));
  }),
);

const filename = input.tool_input?.filename;

if (typeof filename === "string" && !/^\.playwright-mcp\/[\w-][\w.-]*$/.test(filename)) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          `Screenshot name "${filename}" isn't directly in .playwright-mcp/. Pass a name such as ` +
          ".playwright-mcp/dashboard-light.png.",
      },
    }),
  );
}
