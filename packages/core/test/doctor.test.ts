import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { runDoctor } from "../src/doctor.js";
import { EXIT_CODES } from "../src/exit-codes.js";
import { createFakeBinary, withEnv, withPrependedPath } from "./helpers/fake-bin.js";

describe("doctor", () => {
  it("reports human action required when github auth is unavailable", async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), "opndog-doctor-"));
    const binDir = path.join(cwd, "bin");

    await createFakeBinary(
      binDir,
      "git",
      `#!/bin/sh
if [ "$1" = "--version" ]; then
  echo "git version test"
  exit 0
fi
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

    const restorePath = withPrependedPath(binDir);
    const restoreEnv = withEnv({
      GITHUB_TOKEN: undefined,
      OPNDOG_TOKEN: undefined
    });

    try {
      const result = await runDoctor({
        cwd,
        githubAuthMode: "auto"
      });

      expect(result.ok).toBe(false);
      expect(result.exitCode).toBe(EXIT_CODES.HUMAN_ACTION_REQUIRED);
      const githubCheck = result.checks.find((item) => item.name === "github-auth");
      expect(githubCheck?.status).toBe("fail");
      expect(githubCheck?.message).toContain("No usable GitHub authentication");
    } finally {
      restoreEnv();
      restorePath();
      await fs.rm(cwd, { recursive: true, force: true });
    }
  });

  it("passes github check in auto mode when GITHUB_TOKEN is set", async () => {
    const restoreEnv = withEnv({
      GITHUB_TOKEN: "token",
      OPNDOG_TOKEN: "opn-token"
    });

    try {
      const result = await runDoctor({
        githubAuthMode: "auto"
      });

      const githubCheck = result.checks.find((item) => item.name === "github-auth");
      expect(githubCheck?.status).toBe("pass");
      expect(result.capabilities.github.ready).toBe(true);
    } finally {
      restoreEnv();
    }
  });
});
