import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { EXIT_CODES } from "../../src/exit-codes.js";
import { runShip } from "../../src/ship.js";
import { createFakeBinary, withEnv, withPrependedPath } from "../helpers/fake-bin.js";
import { startMockServer } from "../helpers/mock-server.js";

describe("ship e2e", () => {
  it("runs full ship flow with mocked GitHub and opn.dog APIs", async () => {
    const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-ship-"));
    const binDir = path.join(projectDir, "bin");

    await fs.mkdir(path.join(projectDir, "docs"), { recursive: true });

    await fs.writeFile(path.join(projectDir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n", "utf8");
    await fs.writeFile(path.join(projectDir, "README.md"), "# ship test\n", "utf8");
    await fs.writeFile(
      path.join(projectDir, "opndog.json"),
      JSON.stringify(
        {
          name: "ship-test",
          template: "node-api",
          tags: ["security", "test"]
        },
        null,
        2
      ),
      "utf8"
    );

    await fs.writeFile(
      path.join(projectDir, "package.json"),
      JSON.stringify(
        {
          name: "ship-test",
          version: "0.0.0",
          scripts: {
            lint: "echo lint",
            typecheck: "echo typecheck",
            "test:unit": "echo unit",
            "test:integration": "echo integration",
            "test:e2e": "echo e2e",
            coverage: "echo coverage"
          }
        },
        null,
        2
      ),
      "utf8"
    );

    await createFakeBinary(
      binDir,
      "pnpm",
      `#!/bin/sh
if [ "$1" = "audit" ]; then
  echo '{"vulnerabilities":{}}'
  exit 0
fi
if [ "$1" = "run" ]; then
  shift
  if [ "$1" = "-s" ]; then
    shift
  fi
  script="$1"
  if [ "$script" = "coverage" ]; then
    mkdir -p coverage
    cat > coverage/coverage-summary.json <<'JSON'
{
  "total": {
    "lines": { "pct": 96 },
    "statements": { "pct": 96 }
  }
}
JSON
  fi
  exit 0
fi
exit 0
`
    );

    await createFakeBinary(
      binDir,
      "git",
      `#!/bin/sh
cmd="$1"
shift
if [ "$cmd" = "rev-parse" ]; then exit 1; fi
if [ "$cmd" = "init" ]; then exit 0; fi
if [ "$cmd" = "add" ]; then exit 0; fi
if [ "$cmd" = "status" ]; then echo " M README.md"; exit 0; fi
if [ "$cmd" = "commit" ]; then exit 0; fi
if [ "$cmd" = "branch" ]; then exit 0; fi
if [ "$cmd" = "remote" ]; then
  sub="$1"
  if [ "$sub" = "get-url" ]; then exit 1; fi
  exit 0
fi
if [ "$cmd" = "push" ]; then exit 0; fi
if [ "$cmd" = "config" ]; then echo "ok"; exit 0; fi
exit 0
`
    );

    const githubServer = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "GET" && url.pathname === "/user") {
        return {
          status: 200,
          body: {
            login: "octo"
          }
        };
      }

      if (request.method === "POST" && url.pathname === "/user/repos") {
        return {
          status: 201,
          body: {
            id: 100
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const opndogServer = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "POST" && url.pathname === "/api/v1/projects") {
        return {
          status: 200,
          body: {
            id: "project-e2e"
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const restorePath = withPrependedPath(binDir);
    const restoreEnv = withEnv({
      GITHUB_TOKEN: "token-e2e",
      GITHUB_API_URL: githubServer.url,
      OPNDOG_TOKEN: "opndog-token-e2e",
      OPNDOG_BASE_URL: `${opndogServer.url}/api/v1`
    });

    try {
      const result = await runShip({
        cwd: projectDir,
        owner: "octo",
        repo: "ship-e2e",
        auth: "token",
        profile: "baseline"
      });

      expect(result.ok).toBe(true);
      expect(result.exitCode).toBe(EXIT_CODES.SUCCESS);

      const shipStateRaw = await fs.readFile(path.join(projectDir, ".opndog", "ship-state.json"), "utf8");
      const shipState = JSON.parse(shipStateRaw) as {
        steps: Array<{ name: string; status: string }>;
      };

      expect(
        shipState.steps.map((item) => ({
          name: item.name,
          status: item.status
        }))
      ).toEqual([
        { name: "quality", status: "passed" },
        { name: "security", status: "passed" },
        { name: "publish github", status: "passed" },
        { name: "submit", status: "passed" }
      ]);

      const manifestRaw = await fs.readFile(path.join(projectDir, "opndog.json"), "utf8");
      const manifest = JSON.parse(manifestRaw) as {
        repositoryUrl?: string;
      };

      expect(manifest.repositoryUrl).toBe("https://github.com/octo/ship-e2e");

      const projectSubmitRequest = opndogServer.requests.find((item) =>
        item.method === "POST" && item.url.startsWith("/api/v1/projects")
      );

      expect(projectSubmitRequest).toBeDefined();
      expect(projectSubmitRequest?.bodyJson).toMatchObject({
        title: "ship-test",
        repoUrl: "https://github.com/octo/ship-e2e",
        status: "project"
      });

      const securityReportPath = path.join(projectDir, "reports", "security-summary.json");
      const securityReportRaw = await fs.readFile(securityReportPath, "utf8");
      const securityReport = JSON.parse(securityReportRaw) as {
        decision: { passed: boolean };
      };

      expect(securityReport.decision.passed).toBe(true);
    } finally {
      restoreEnv();
      restorePath();
      await githubServer.close();
      await opndogServer.close();
      await fs.rm(projectDir, { recursive: true, force: true });
    }
  }, 20_000);

  it("creates handoff on missing github auth and resumes successfully after auth is provided", async () => {
    const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-ship-resume-"));
    const binDir = path.join(projectDir, "bin");

    await fs.mkdir(path.join(projectDir, "docs"), { recursive: true });
    await fs.writeFile(path.join(projectDir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n", "utf8");
    await fs.writeFile(path.join(projectDir, "README.md"), "# ship resume\n", "utf8");
    await fs.writeFile(
      path.join(projectDir, "opndog.json"),
      JSON.stringify(
        {
          name: "ship-resume",
          template: "node-api",
          tags: ["security"]
        },
        null,
        2
      ),
      "utf8"
    );

    await fs.writeFile(
      path.join(projectDir, "package.json"),
      JSON.stringify(
        {
          name: "ship-resume",
          version: "0.0.0",
          scripts: {
            lint: "echo lint",
            typecheck: "echo typecheck",
            "test:unit": "echo unit",
            "test:integration": "echo integration",
            "test:e2e": "echo e2e",
            coverage: "echo coverage"
          }
        },
        null,
        2
      ),
      "utf8"
    );

    await createFakeBinary(
      binDir,
      "pnpm",
      `#!/bin/sh
if [ "$1" = "audit" ]; then
  echo '{"vulnerabilities":{}}'
  exit 0
fi
if [ "$1" = "run" ]; then
  shift
  if [ "$1" = "-s" ]; then
    shift
  fi
  script="$1"
  if [ "$script" = "coverage" ]; then
    mkdir -p coverage
    cat > coverage/coverage-summary.json <<'JSON'
{
  "total": {
    "lines": { "pct": 96 },
    "statements": { "pct": 96 }
  }
}
JSON
  fi
  exit 0
fi
exit 0
`
    );

    await createFakeBinary(
      binDir,
      "git",
      `#!/bin/sh
cmd="$1"
shift
if [ "$cmd" = "rev-parse" ]; then exit 1; fi
if [ "$cmd" = "init" ]; then exit 0; fi
if [ "$cmd" = "add" ]; then exit 0; fi
if [ "$cmd" = "status" ]; then echo " M README.md"; exit 0; fi
if [ "$cmd" = "commit" ]; then exit 0; fi
if [ "$cmd" = "branch" ]; then exit 0; fi
if [ "$cmd" = "remote" ]; then
  sub="$1"
  if [ "$sub" = "get-url" ]; then exit 1; fi
  exit 0
fi
if [ "$cmd" = "push" ]; then exit 0; fi
if [ "$cmd" = "config" ]; then echo "ok"; exit 0; fi
exit 0
`
    );

    await createFakeBinary(
      binDir,
      "gh",
      `#!/bin/sh
if [ "$1" = "--version" ]; then exit 0; fi
if [ "$1" = "auth" ]; then exit 1; fi
exit 1
`
    );

    const githubServer = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "GET" && url.pathname === "/user") {
        return {
          status: 200,
          body: {
            login: "octo"
          }
        };
      }

      if (request.method === "POST" && url.pathname === "/user/repos") {
        return {
          status: 201,
          body: {
            id: 200
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const opndogServer = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "POST" && url.pathname === "/api/v1/projects") {
        return {
          status: 200,
          body: {
            id: "project-resume"
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const restorePath = withPrependedPath(binDir);

    try {
      const firstEnv = withEnv({
        GITHUB_TOKEN: undefined,
        OPNDOG_TOKEN: "opndog-token-e2e",
        OPNDOG_BASE_URL: `${opndogServer.url}/api/v1`
      });

      const firstRun = await runShip({
        cwd: projectDir,
        owner: "octo",
        repo: "ship-resume",
        auth: "auto",
        profile: "baseline"
      });

      firstEnv();

      expect(firstRun.ok).toBe(false);
      expect(firstRun.exitCode).toBe(EXIT_CODES.HUMAN_ACTION_REQUIRED);

      const handoffPath = path.join(projectDir, ".opndog", "handoff.json");
      const handoffExists = await fs
        .access(handoffPath)
        .then(() => true)
        .catch(() => false);
      expect(handoffExists).toBe(true);

      const secondEnv = withEnv({
        GITHUB_TOKEN: "token-e2e-resume",
        GITHUB_API_URL: githubServer.url,
        OPNDOG_TOKEN: "opndog-token-e2e",
        OPNDOG_BASE_URL: `${opndogServer.url}/api/v1`
      });

      const resumedRun = await runShip({
        cwd: projectDir,
        owner: "octo",
        repo: "ship-resume",
        auth: "token",
        profile: "baseline",
        resume: true
      });

      secondEnv();

      expect(resumedRun.ok).toBe(true);
      expect(resumedRun.exitCode).toBe(EXIT_CODES.SUCCESS);

      const stateRaw = await fs.readFile(path.join(projectDir, ".opndog", "ship-state.json"), "utf8");
      const state = JSON.parse(stateRaw) as { steps: Array<{ name: string; status: string }> };

      expect(state.steps.every((step) => step.status === "passed")).toBe(true);
    } finally {
      restorePath();
      await githubServer.close();
      await opndogServer.close();
      await fs.rm(projectDir, { recursive: true, force: true });
    }
  }, 20_000);
});
