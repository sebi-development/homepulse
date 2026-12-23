import { join } from "node:path";
import { expect, test } from "vitest";

import { bin, root, run } from "./run.ts";

type Report = {
  modules: { source: string }[];
  summary: { violations: { rule: { name: string } }[] };
};

const config = join(root, ".dependency-cruiser.cjs");

const cruise = (cwd: string, pattern: string): Report => {
  const args = ["--config", config, "--output-type", "json", pattern];
  const report: Report = JSON.parse(run(bin("depcruise"), args, cwd).stdout);
  return report;
};

const fixture = (name: string): Report =>
  cruise(join(root, "tooling/fixtures/arch", name), "{apps,packages}/*/src/**/*.ts");

const brokenRules = (report: Report): string[] =>
  report.summary.violations.map((violation) => violation.rule.name);

test("the allowed directions pass", () => {
  const report = fixture("clean");
  expect(report.modules.length).toBeGreaterThanOrEqual(5);
  expect(brokenRules(report)).toEqual([]);
});

test.each([
  ["domain-framework", "domain-is-pure"],
  ["domain-node-io", "domain-is-pure"],
  ["cross-module", "no-cross-module"],
  ["module-adapter", "adapters-only-from-app"],
  ["cycle", "no-circular"],
  ["unresolvable", "not-to-unresolvable"],
  ["package-app", "packages-not-to-apps"],
  ["cross-app", "no-cross-app"],
])("%s breaks %s", (name, rule) => {
  expect(brokenRules(fixture(name))).toContain(rule);
});

// A compiler that dependency-cruiser cannot use makes it skip .ts files and pass.
test("the real run reads every package", () => {
  const report = cruise(root, "{apps,packages}/*/src/**/*.ts");
  const sources = report.modules.map((module) => module.source);
  for (const pkg of ["apps/api", "apps/simulator", "apps/web", "packages/contracts"]) {
    expect(sources).toContain(`${pkg}/src/index.ts`);
  }
});
