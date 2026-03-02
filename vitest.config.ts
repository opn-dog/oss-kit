import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@opndog/core": path.resolve(__dirname, "packages/core/src/index.ts"),
      "@opndog/schemas": path.resolve(__dirname, "packages/schemas/src/index.ts"),
      "@opndog/templates": path.resolve(__dirname, "packages/templates/src/index.ts")
    }
  },
  test: {
    include: ["test/**/*.test.ts", "packages/**/test/**/*.test.ts"],
    passWithNoTests: true
  }
});
