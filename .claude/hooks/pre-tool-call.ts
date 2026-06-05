#!/usr/bin/env npx ts-node --skip-project
/**
 * Pre-tool-call hook for Claude Code.
 *
 * Receives a JSON payload on stdin describing the tool about to be called.
 * Exit 0 → allow.  Exit 2 → block (stderr message shown to user).
 *
 * Register in .claude/settings.json:
 *   "hooks": {
 *     "PreToolCall": [{ "command": "npx ts-node .claude/hooks/pre-tool-call.ts" }]
 *   }
 */

import * as readline from "readline";

const rl = readline.createInterface({ input: process.stdin });
const lines: string[] = [];

rl.on("line", (line) => lines.push(line));
rl.on("close", () => {
  const payload = JSON.parse(lines.join("\n") || "{}");
  const { tool_name, tool_input } = payload;

  if (tool_name === "Bash") {
    const cmd: string = tool_input?.command ?? "";

    // Block attempts to delete environment files
    if (/rm\s+.*\.env(\.local)?/.test(cmd)) {
      process.stderr.write("Hook blocked: deleting .env files is not allowed.\n");
      process.exit(2);
    }

    // Block force-push to any branch
    if (/git\s+push\s+.*--force/.test(cmd)) {
      process.stderr.write("Hook blocked: force-push is not allowed. Use --force-with-lease if needed.\n");
      process.exit(2);
    }
  }

  // Allow everything else
  process.exit(0);
});
