import { expect, test } from "vitest";

import { appInfo } from "./index.ts";

test("web reads the shared contracts", () => {
  expect(appInfo).toEqual({ name: "web", contractVersion: "v1" });
});
