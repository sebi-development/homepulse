# Keep the Node.js major in step with .nvmrc and .node-version, and pnpm with
# "packageManager" in package.json. tooling/consistency.test.ts checks both.
FROM node:26.15.1-trixie-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates git \
  && rm -rf /var/lib/apt/lists/*

RUN npm install --global pnpm@12.30.1

# A new named volume copies the owner of the folder it is mounted on, so these
# folders must exist and belong to the node user before the first start.
RUN mkdir -p /pnpm/store /workspace/node_modules \
    /workspace/apps/api/node_modules \
    /workspace/apps/simulator/node_modules \
    /workspace/apps/web/node_modules \
    /workspace/packages/contracts/node_modules \
    /workspace/packages/config/node_modules \
  && chown -R node:node /pnpm /workspace

USER node
WORKDIR /workspace
