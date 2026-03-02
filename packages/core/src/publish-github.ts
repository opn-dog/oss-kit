import fs from "node:fs/promises";
import path from "node:path";

import { detectGitHubAuthState, type GitHubAuthMode } from "./auth.js";
import { EXIT_CODES, type ExitCode } from "./exit-codes.js";
import { ensureDir, writeJson } from "./io.js";
import { execCmd } from "./process.js";

export type PublishAuthMode = GitHubAuthMode;

export type PublishGitHubOptions = {
  owner: string;
  repo: string;
  auth: PublishAuthMode;
  cwd?: string;
  handoff?: boolean;
  handoffReason?: string;
};

export type PublishGitHubResult = {
  ok: boolean;
  exitCode: ExitCode;
  repositoryUrl?: string;
  message: string;
  handoffPath?: string;
};

const REPO_PART = /^[a-zA-Z0-9._-]+$/;
const DEFAULT_GITHUB_API_URL = "https://api.github.com";

export async function publishGithub(options: PublishGitHubOptions): Promise<PublishGitHubResult> {
  const cwd = options.cwd ?? process.cwd();

  if (!REPO_PART.test(options.owner) || !REPO_PART.test(options.repo)) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      message: "Invalid owner or repo name"
    };
  }

  const repositoryUrl = `https://github.com/${options.owner}/${options.repo}`;
  const githubApiUrl = normalizeBaseUrl(process.env.GITHUB_API_URL ?? DEFAULT_GITHUB_API_URL);
  const authState = await detectGitHubAuthState(options.auth, cwd);

  if (options.handoff || !authState.ready || authState.resolvedMode === "device") {
    const handoff = await writeGithubHandoff({
      cwd,
      owner: options.owner,
      repo: options.repo,
      repositoryUrl,
      reason:
        options.handoffReason ??
        [authState.message, ...authState.remediation].filter(Boolean).join(" ")
    });

    return {
      ok: false,
      exitCode: EXIT_CODES.HUMAN_ACTION_REQUIRED,
      repositoryUrl,
      message:
        "Human handoff is required for publish. Use the generated scripts in .opndog/ to complete publish and submit.",
      handoffPath: handoff.handoffPath
    };
  }

  try {
    if (authState.resolvedMode === "token") {
      const token = process.env.GITHUB_TOKEN;
      if (!token) {
        return {
          ok: false,
          exitCode: EXIT_CODES.HUMAN_ACTION_REQUIRED,
          repositoryUrl,
          message: "GITHUB_TOKEN is required for token auth."
        };
      }

      await createRepoWithToken(options.owner, options.repo, token, githubApiUrl);
    } else {
      const result = await execCmd(
        "gh",
        [
          "repo",
          "create",
          `${options.owner}/${options.repo}`,
          "--public",
          "--source",
          cwd,
          "--remote",
          "origin",
          "--push"
        ],
        cwd
      );
      if (result.code !== 0) {
        return {
          ok: false,
          exitCode: EXIT_CODES.EXTERNAL_FAILURE,
          message: `gh repo create failed: ${result.stderr || result.stdout}`
        };
      }
    }

    await ensureGitPush(cwd, repositoryUrl);

    return {
      ok: true,
      exitCode: EXIT_CODES.SUCCESS,
      repositoryUrl,
      message: `Published ${repositoryUrl}`
    };
  } catch (error) {
    return {
      ok: false,
      exitCode: EXIT_CODES.EXTERNAL_FAILURE,
      message: `GitHub publish failed: ${String(error)}`
    };
  }
}

async function createRepoWithToken(
  owner: string,
  repo: string,
  token: string,
  githubApiUrl: string
): Promise<void> {
  const userResponse = await fetch(`${githubApiUrl}/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json"
    }
  });

  if (!userResponse.ok) {
    throw new Error(`Unable to authenticate token: ${userResponse.status}`);
  }

  const user = (await userResponse.json()) as { login?: string };
  const createUrl = user.login === owner
    ? `${githubApiUrl}/user/repos`
    : `${githubApiUrl}/orgs/${owner}/repos`;

  const createResponse = await fetch(createUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name: repo,
      private: false,
      description: "Generated and published by opndog"
    })
  });

  if (!createResponse.ok && createResponse.status !== 422) {
    const body = await createResponse.text();
    throw new Error(`GitHub API create failed (${createResponse.status}): ${body}`);
  }
}

async function ensureGitPush(cwd: string, repositoryUrl: string): Promise<void> {
  const isRepo = await execCmd("git", ["rev-parse", "--is-inside-work-tree"], cwd);
  if (isRepo.code !== 0) {
    const init = await execCmd("git", ["init"], cwd);
    if (init.code !== 0) {
      throw new Error(init.stderr || "git init failed");
    }
  }

  await execCmd("git", ["add", "-A"], cwd);

  const status = await execCmd("git", ["status", "--porcelain"], cwd);
  if (status.stdout.trim()) {
    const commit = await execCmd("git", ["commit", "-m", "chore: initial secure scaffold"], cwd);
    if (commit.code !== 0) {
      const configName = await execCmd("git", ["config", "user.name"], cwd);
      const configEmail = await execCmd("git", ["config", "user.email"], cwd);
      if (configName.code !== 0 || configEmail.code !== 0) {
        throw new Error("git user.name and user.email must be configured before publish");
      }
      throw new Error(commit.stderr || "git commit failed");
    }
  }

  await execCmd("git", ["branch", "-M", "main"], cwd);

  const remote = await execCmd("git", ["remote", "get-url", "origin"], cwd);
  if (remote.code !== 0) {
    await execCmd("git", ["remote", "add", "origin", `${repositoryUrl}.git`], cwd);
  } else if (!remote.stdout.includes(repositoryUrl)) {
    await execCmd("git", ["remote", "set-url", "origin", `${repositoryUrl}.git`], cwd);
  }

  const push = await execCmd("git", ["push", "-u", "origin", "main"], cwd);
  if (push.code !== 0) {
    throw new Error(push.stderr || push.stdout || "git push failed");
  }
}

type HandoffPaths = {
  handoffPath: string;
  publishScriptPath: string;
  submitScriptPath: string;
};

async function writeGithubHandoff(args: {
  cwd: string;
  owner: string;
  repo: string;
  repositoryUrl: string;
  reason: string;
}): Promise<HandoffPaths> {
  const handoffDir = path.join(args.cwd, ".opndog");
  await ensureDir(handoffDir);

  const handoffPath = path.join(handoffDir, "handoff.json");
  const publishScriptPath = path.join(handoffDir, "publish.sh");
  const submitScriptPath = path.join(handoffDir, "submit.sh");

  await writeJson(handoffPath, {
    kind: "opndog-handoff",
    version: 1,
    createdAt: new Date().toISOString(),
    reason: args.reason,
    owner: args.owner,
    repo: args.repo,
    repositoryUrl: args.repositoryUrl,
    commands: {
      publish:
        `gh repo create ${args.owner}/${args.repo} --public --source . --remote origin --push`,
      submit:
        `opndog submit --from-manifest --repo-url ${args.repositoryUrl} --status project --json`
    },
    files: {
      publishScript: ".opndog/publish.sh",
      submitScript: ".opndog/submit.sh"
    }
  });

  await fs.writeFile(
    publishScriptPath,
    `#!/bin/sh
set -e

repo_url="${args.repositoryUrl}"

if command -v gh >/dev/null 2>&1; then
  gh repo create ${args.owner}/${args.repo} --public --source . --remote origin --push || true
fi

git add -A
if [ -n "$(git status --porcelain)" ]; then
  git commit -m "chore: publish scaffold"
fi

git branch -M main
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "${args.repositoryUrl}.git"
else
  git remote add origin "${args.repositoryUrl}.git"
fi

git push -u origin main

echo "Published to ${args.repositoryUrl}"
`,
    "utf8"
  );
  await fs.chmod(publishScriptPath, 0o755);

  await fs.writeFile(
    submitScriptPath,
    buildSubmitScript(args.repositoryUrl),
    "utf8"
  );
  await fs.chmod(submitScriptPath, 0o755);

  return {
    handoffPath,
    publishScriptPath,
    submitScriptPath
  };
}

export async function writeSubmitHandoff(
  cwd: string,
  repositoryUrl: string
): Promise<{ submitScriptPath: string }> {
  const handoffDir = path.join(cwd, ".opndog");
  await ensureDir(handoffDir);

  const submitScriptPath = path.join(handoffDir, "submit.sh");
  await fs.writeFile(submitScriptPath, buildSubmitScript(repositoryUrl), "utf8");
  await fs.chmod(submitScriptPath, 0o755);

  return { submitScriptPath };
}

function buildSubmitScript(repositoryUrl: string): string {
  return `#!/bin/sh
set -e

if [ -z "$OPNDOG_TOKEN" ]; then
  echo "OPNDOG_TOKEN is required for submit"
  exit 1
fi

opndog submit --from-manifest --repo-url "${repositoryUrl}" --status project --json
`;
}

function normalizeBaseUrl(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}
