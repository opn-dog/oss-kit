import { EXIT_CODES, type ExitCode } from "./exit-codes.js";
import { detectGitHubAuthState, isCommandAvailable, type GitHubAuthMode } from "./auth.js";

export type DoctorCheck = {
  name: string;
  status: "pass" | "fail";
  message: string;
  remediation?: string[];
};

export type DoctorResult = {
  ok: boolean;
  exitCode: ExitCode;
  checks: DoctorCheck[];
  capabilities: {
    gitAvailable: boolean;
    github: {
      requestedMode: GitHubAuthMode;
      resolvedMode: "token" | "gh" | "device" | "none";
      tokenAvailable: boolean;
      ghAvailable: boolean;
      ghAuthenticated: boolean;
      ready: boolean;
    };
    opndogTokenAvailable: boolean;
  };
  message: string;
};

export async function runDoctor(options: {
  cwd?: string;
  githubAuthMode?: GitHubAuthMode;
} = {}): Promise<DoctorResult> {
  const cwd = options.cwd ?? process.cwd();
  const githubAuthMode = options.githubAuthMode ?? "auto";

  const gitAvailable = await isCommandAvailable("git", ["--version"], cwd);
  const github = await detectGitHubAuthState(githubAuthMode, cwd);
  const opndogTokenAvailable = Boolean(process.env.OPNDOG_TOKEN);

  const checks: DoctorCheck[] = [
    {
      name: "git",
      status: gitAvailable ? "pass" : "fail",
      message: gitAvailable ? "git is available." : "git is not available in PATH.",
      ...(gitAvailable
        ? {}
        : {
            remediation: ["Install git and ensure it is on PATH before using publish/ship commands."]
          })
    },
    {
      name: "github-auth",
      status: github.ready ? "pass" : "fail",
      message: github.message,
      remediation: github.remediation
    },
    {
      name: "opndog-auth",
      status: opndogTokenAvailable ? "pass" : "fail",
      message: opndogTokenAvailable
        ? "OPNDOG_TOKEN is available."
        : "OPNDOG_TOKEN is missing; submit/connect API operations will require handoff.",
      ...(opndogTokenAvailable
        ? {}
        : {
            remediation: [
              "Set OPNDOG_TOKEN before running connect/submit, or use generated handoff scripts."
            ]
          })
    }
  ];

  const failedChecks = checks.filter((item) => item.status === "fail");
  const ok = failedChecks.length === 0;

  return {
    ok,
    exitCode: ok ? EXIT_CODES.SUCCESS : EXIT_CODES.HUMAN_ACTION_REQUIRED,
    checks,
    capabilities: {
      gitAvailable,
      github: {
        requestedMode: github.requestedMode,
        resolvedMode: github.resolvedMode,
        tokenAvailable: github.tokenAvailable,
        ghAvailable: github.ghAvailable,
        ghAuthenticated: github.ghAuthenticated,
        ready: github.ready
      },
      opndogTokenAvailable
    },
    message: ok
      ? "Environment is ready for fully automated ship flow."
      : "Environment needs human action for one or more integrations."
  };
}
