import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

import { root } from "./run.ts";

const read = (path: string): string => readFileSync(join(root, path), "utf8");

const dockerfile = read(".devcontainer/Dockerfile");

test("Node.js versions agree", () => {
  const pinned = read(".nvmrc").trim();
  expect(read(".node-version").trim()).toBe(pinned);
  expect(dockerfile).toMatch(new RegExp(`^FROM node:${pinned}\\.`, "m"));
});

test("the image installs the pnpm version from packageManager", () => {
  const { packageManager }: { packageManager: string } = JSON.parse(read("package.json"));
  expect(dockerfile).toContain(`npm install --global ${packageManager}`);
});

test("every workspace package keeps node_modules in a volume", () => {
  const compose = read(".devcontainer/compose.yaml");
  const packages = ["apps", "packages"].flatMap((group) =>
    readdirSync(join(root, group)).map((name) => `${group}/${name}`),
  );
  for (const path of packages) {
    expect(compose).toContain(`:/workspace/${path}/node_modules`);
    expect(dockerfile).toContain(`/workspace/${path}/node_modules`);
  }
});
