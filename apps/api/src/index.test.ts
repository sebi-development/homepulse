import { expect, test } from "vitest";

import { appInfo } from "./index.ts";

test("api reads the shared contracts", () => {
  expect(appInfo).toEqual({ name: "api", contractVersion: "v1" });
});
