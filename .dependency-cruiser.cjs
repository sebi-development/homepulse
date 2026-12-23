/** Architecture rules of ADR-0003. Each rule has a failing fixture in tooling/fixtures/arch. */
const API = "^apps/api/src";

module.exports = {
  forbidden: [
    {
      name: "domain-is-pure",
      severity: "error",
      comment: "domain/ may import only domain/ and packages/contracts.",
      from: { path: `${API}/domain/`, pathNot: "\\.test\\.ts$" },
      to: { pathNot: [`${API}/domain/`, "^packages/contracts/"] },
    },
    {
      name: "no-cross-module",
      severity: "error",
      comment: "A module never imports another module; use domain events or ports.",
      from: { path: `${API}/modules/([^/]+)/` },
      to: { path: `${API}/modules/`, pathNot: `${API}/modules/$1/` },
    },
    {
      name: "adapters-only-from-app",
      severity: "error",
      comment: "Only app.ts wires adapters.",
      from: {
        path: "^(apps|packages)/",
        pathNot: [`${API}/(app(\\.test)?\\.ts$|adapters/)`, "^apps/api/test/"],
      },
      to: { path: `${API}/adapters/` },
    },
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    { name: "not-to-unresolvable", severity: "error", from: {}, to: { couldNotResolve: true } },
    {
      name: "packages-not-to-apps",
      severity: "error",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "no-cross-app",
      severity: "error",
      from: { path: "^apps/([^/]+)/" },
      to: { path: "^apps/", pathNot: "^apps/$1/" },
    },
  ],
  options: {
    // Count type-only imports: `import type` from Fastify in domain/ is a violation too.
    tsPreCompilationDeps: true,
    doNotFollow: { path: "node_modules" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["types", "import", "node", "default"],
    },
  },
};
