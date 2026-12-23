import { expect, test } from "vitest";

import { CONFIG_PACKAGE } from "./index.ts";

test("config package has its workspace name", () => {
  expect(CONFIG_PACKAGE).toBe("@homepulse/config");
});
