import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { EXIT_CODES } from "../src/exit-codes.js";
import { getQualityPreflightIssue, runQualityGate } from "../src/quality.js";

describe("quality production preflight", () => {
  it("fails fast with a clear message when dev tools are missing in production mode", async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-quality-preflight-"));

    const packageJson = {
      name: "demo",
      scripts: {
        lint: "eslint .",
        typecheck: "tsc --noEmit",
        "test:unit": "vitest run",
        "test:integration": "vitest run test/integration",
        "test:e2e": "playwright test",
        coverage: "vitest run --coverage"
      },
      devDependencies: {
        eslint: "9.0.0",
        typescript: "5.0.0",
        vitest: "2.0.0",
        "@playwright/test": "1.0.0"
      }
    };

    await fs.writeFile(path.join(cwd, "package.json"), JSON.stringify(packageJson, null, 2), "utf8");
    await fs.writeFile(path.join(cwd, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n", "utf8");

    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";

    try {
      const result = await runQualityGate({ cwd });

      expect(result.exitCode).toBe(EXIT_CODES.QUALITY_GATE_FAILURE);
      expect(result.report.ok).toBe(false);
      expect(result.report.checks[0]?.name).toBe("environment-preflight");
      expect(result.report.checks[0]?.output).toContain("Missing tools");
      expect(result.report.checks[0]?.output).toContain("pnpm install --prod=false");
    } finally {
      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }
      await fs.rm(cwd, { recursive: true, force: true });
    }
  });

  it("does not report preflight issue when required binaries exist", async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-quality-preflight-ok-"));

    const scripts = {
      lint: "eslint .",
      typecheck: "tsc --noEmit",
      "test:unit": "vitest run",
      "test:e2e": "playwright test"
    };

    await fs.mkdir(path.join(cwd, "node_modules", ".bin"), { recursive: true });
    for (const bin of ["eslint", "tsc", "vitest", "playwright"]) {
      const binPath = path.join(cwd, "node_modules", ".bin", bin);
      await fs.writeFile(binPath, "#!/bin/sh\nexit 0\n", "utf8");
      await fs.chmod(binPath, 0o755);
    }

    try {
      const issue = await getQualityPreflightIssue(
        cwd,
        {
          scripts,
          devDependencies: {
            eslint: "9.0.0"
          }
        },
        "pnpm",
        {
          NODE_ENV: "production"
        }
      );

      expect(issue).toBeNull();
    } finally {
      await fs.rm(cwd, { recursive: true, force: true });
    }
  });
});
