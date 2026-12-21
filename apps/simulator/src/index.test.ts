import { expect, test } from "vitest";

import { appInfo } from "./index.ts";

test("simulator reads the shared contracts", () => {
  expect(appInfo).toEqual({ name: "simulator", contractVersion: "v1" });
});
