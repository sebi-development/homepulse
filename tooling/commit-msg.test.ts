import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

import { root, run } from "./run.ts";

const accepts = (message: string): boolean => {
  const directory = mkdtempSync(join(tmpdir(), "commit-msg-"));
  const file = join(directory, "message");
  writeFileSync(file, message);
  const { status } = run("sh", [join(root, ".githooks/commit-msg"), file]);
  rmSync(directory, { recursive: true });
  return status === 0;
};

test.each([
  "feat(api): add health route\n",
  "chore!: drop Node 22\n\nBody text.\n",
  "Merge branch 'main' into feat/x\n",
  "docs: explain hooks\n\nCo-Authored-By: A Person <a@example.com>\n",
])("accepts %j", (message) => {
  expect(accepts(message)).toBe(true);
});

test.each([
  "added a thing\n",
  "feat: \n",
  "feat: x\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n",
  "feat: x\n\nco-authored-by: someone <noreply@anthropic.com>\n",
  "feat: x\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\n",
  "feat: x\n\nClaude-Session: https://claude.ai/code/session_1\n",
])("rejects %j", (message) => {
  expect(accepts(message)).toBe(false);
});
