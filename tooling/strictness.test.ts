import { join } from "node:path";
import { expect, test } from "vitest";

import { bin, root, run } from "./run.ts";

const fixtures = join(root, "tooling/fixtures");

test.each([
  ["enum", "TS1294"],
  ["parameter-property", "TS1294"],
  ["type-import", "TS1484"],
])("typecheck rejects %s", (name, code) => {
  const result = run(bin("tsc"), ["-p", join(fixtures, "typecheck", name)]);
  expect(result.status).not.toBe(0);
  expect(result.output).toContain(code);
});

test.each([
  ["floating-promise", "no-floating-promises"],
  ["explicit-any", "no-explicit-any"],
  ["date-now", "no-restricted-properties"],
])("lint rejects %s", (name, rule) => {
  const directory = join(fixtures, "lint", name);
  const config = join(root, ".oxlintrc.json");
  const result = run(bin("oxlint"), ["--config", config, "--no-ignore", "."], directory);
  expect(result.status).not.toBe(0);
  expect(result.output).toContain(rule);
});

test("Node.js runs TypeScript that imports a workspace package", () => {
  const script = 'import { appInfo } from "./src/index.ts"; console.log(appInfo.contractVersion);';
  const result = run("node", ["--input-type=module", "--eval", script], join(root, "apps/api"));
  expect(result.output.trim()).toBe("v1");
});
