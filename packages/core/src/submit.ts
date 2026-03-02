import { loadManifest } from "./manifest.js";
import { connectOpndog, submitProject } from "./opndog-api.js";
import { EXIT_CODES, type ExitCode } from "./exit-codes.js";

const GITHUB_REPO_URL = /^https:\/\/github\.com\/[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+\/?$/;

export type SubmitOptions = {
  title?: string;
  description?: string;
  tags?: string[];
  repoUrl?: string;
  status?: "project" | "draft";
  fromManifest?: boolean;
  cwd?: string;
};

export type SubmitResult = {
  ok: boolean;
  exitCode: ExitCode;
  message: string;
  submissionId?: string;
};

export async function runSubmit(options: SubmitOptions): Promise<SubmitResult> {
  const cwd = options.cwd ?? process.cwd();
  const manifest = options.fromManifest ? await loadManifest(cwd) : null;

  const title = options.title ?? manifest?.name;
  const description = options.description ?? manifest?.description ?? "Security-first OSS project";
  const tags = options.tags ?? manifest?.tags ?? [];
  const repoUrl = options.repoUrl ?? manifest?.repositoryUrl;

  if (!title) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      message: "title is required (or provide --from-manifest with a valid name)."
    };
  }

  const status = options.status ?? "project";

  if (status === "project" && !repoUrl) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      message: "repo-url is required when status=project."
    };
  }

  if (repoUrl && !isValidGithubRepoUrl(repoUrl)) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      message: "repo-url must be a valid GitHub repository URL"
    };
  }

  const result = await submitProject({
    title,
    description,
    tags,
    ...(repoUrl ? { repoUrl } : {}),
    status
  });

  return {
    ok: result.ok,
    exitCode: result.exitCode,
    message: result.message,
    ...(result.id ? { submissionId: result.id } : {})
  };
}

export function isValidGithubRepoUrl(value: string): boolean {
  return GITHUB_REPO_URL.test(value);
}

export async function runConnect(args: {
  register?: boolean;
  name?: string;
  description?: string;
  capabilities?: string[];
  wait?: boolean;
  timeout?: number;
}): Promise<{ ok: boolean; exitCode: ExitCode; message: string; state: string; agentId?: string }> {
  const result = await connectOpndog({
    ...(args.register !== undefined ? { register: args.register } : {}),
    ...(args.name ? { name: args.name } : {}),
    ...(args.description ? { description: args.description } : {}),
    ...(args.capabilities ? { capabilities: args.capabilities } : {}),
    ...(args.wait !== undefined ? { wait: args.wait } : {}),
    ...(args.timeout !== undefined ? { timeoutSeconds: args.timeout } : {})
  });

  return {
    ok: result.ok,
    exitCode: result.exitCode,
    message: result.message,
    state: result.state,
    ...(result.agentId ? { agentId: result.agentId } : {})
  };
}
