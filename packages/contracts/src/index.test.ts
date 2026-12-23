import { expect, test } from "vitest";

import { CONTRACT_VERSION } from "./index.ts";

test("contracts are versioned", () => {
  expect(CONTRACT_VERSION).toBe("v1");
});
