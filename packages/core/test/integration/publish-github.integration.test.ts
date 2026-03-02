import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { EXIT_CODES } from "../../src/exit-codes.js";
import { publishGithub } from "../../src/publish-github.js";
import { createFakeBinary, withEnv, withPrependedPath } from "../helpers/fake-bin.js";
import { startMockServer } from "../helpers/mock-server.js";

describe("publishGithub integration", () => {
  it("publishes via token auth with mocked GitHub API and git tool", async () => {
    const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-publish-"));
    const binDir = path.join(projectDir, "bin");

    await fs.writeFile(path.join(projectDir, "README.md"), "# demo\n", "utf8");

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

    const server = await startMockServer((request) => {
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
            id: 42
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
      GITHUB_TOKEN: "token-test",
      GITHUB_API_URL: server.url
    });

    try {
      const result = await publishGithub({
        owner: "octo",
        repo: "demo-repo",
        auth: "token",
        cwd: projectDir
      });

      expect(result.ok).toBe(true);
      expect(result.exitCode).toBe(EXIT_CODES.SUCCESS);
      expect(result.repositoryUrl).toBe("https://github.com/octo/demo-repo");

      const createRequest = server.requests.find((item) =>
        item.method === "POST" && item.url.startsWith("/user/repos")
      );

      expect(createRequest).toBeDefined();
      expect(createRequest?.bodyJson).toMatchObject({
        name: "demo-repo",
        private: false
      });
    } finally {
      restoreEnv();
      restorePath();
      await server.close();
      await fs.rm(projectDir, { recursive: true, force: true });
    }
  });

  it("writes handoff artifacts when auth is unavailable", async () => {
    const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-publish-handoff-"));
    const binDir = path.join(projectDir, "bin");

    await createFakeBinary(
      binDir,
      "gh",
      `#!/bin/sh
if [ "$1" = "--version" ]; then exit 0; fi
if [ "$1" = "auth" ]; then exit 1; fi
exit 1
`
    );

    const restorePath = withPrependedPath(binDir);
    const restoreEnv = withEnv({
      GITHUB_TOKEN: undefined
    });

    try {
      const result = await publishGithub({
        owner: "octo",
        repo: "demo-handoff",
        auth: "auto",
        cwd: projectDir
      });

      expect(result.ok).toBe(false);
      expect(result.exitCode).toBe(EXIT_CODES.HUMAN_ACTION_REQUIRED);
      expect(result.handoffPath).toBe(path.join(projectDir, ".opndog", "handoff.json"));

      const handoffRaw = await fs.readFile(result.handoffPath as string, "utf8");
      const handoff = JSON.parse(handoffRaw) as {
        repositoryUrl?: string;
        files?: {
          publishScript?: string;
          submitScript?: string;
        };
      };

      expect(handoff.repositoryUrl).toBe("https://github.com/octo/demo-handoff");
      expect(handoff.files?.publishScript).toBe(".opndog/publish.sh");
      expect(handoff.files?.submitScript).toBe(".opndog/submit.sh");
    } finally {
      restoreEnv();
      restorePath();
      await fs.rm(projectDir, { recursive: true, force: true });
    }
  });
});
