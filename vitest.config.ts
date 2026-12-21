import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    passWithNoTests: true,
    projects: [
      {
        test: {
          name: "unit",
          include: ["{apps/api,apps/simulator,packages/*}/src/**/*.test.ts", "tooling/*.test.ts"],
          exclude: [...configDefaults.exclude, "**/*.contract.test.ts"],
        },
      },
      {
        test: { name: "contract", include: ["{apps,packages}/*/src/**/*.contract.test.ts"] },
      },
      { test: { name: "integration", include: ["apps/api/test/integration/**/*.test.ts"] } },
      { test: { name: "web", include: ["apps/web/src/**/*.test.{ts,tsx}"] } },
    ],
  },
});
