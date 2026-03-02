import path from "node:path";

import type { SecurityProfile } from "./policy.js";
import { EXIT_CODES, type ExitCode } from "./exit-codes.js";
import { ensureDir, readJson, writeJson } from "./io.js";
import { loadManifest, saveManifest } from "./manifest.js";
import { runDoctor } from "./doctor.js";
import { publishGithub, type PublishAuthMode, writeSubmitHandoff } from "./publish-github.js";
import { runQualityGate } from "./quality.js";
import { runSecurityGate } from "./security.js";
import { runSubmit } from "./submit.js";

export type ShipOptions = {
  cwd?: string;
  profile?: SecurityProfile;
  owner?: string;
  repo?: string;
  auth?: PublishAuthMode;
  allowRiskAcceptance?: boolean;
  riskReason?: string;
  riskApprover?: string;
  title?: string;
  description?: string;
  tags?: string[];
  resume?: boolean;
};

export type ShipResult = {
  ok: boolean;
  exitCode: ExitCode;
  message: string;
  details: {
    doctor?: unknown;
    quality?: unknown;
    security?: unknown;
    publish?: unknown;
    submit?: unknown;
    handoff?: unknown;
  };
};

type StepStatus = "pending" | "passed" | "failed";
type StepName = "quality" | "security" | "publish github" | "submit";

type ShipState = {
  startedAt: string;
  updatedAt: string;
  steps: Array<{
    name: StepName;
    status: StepStatus;
    message: string;
  }>;
  context: {
    repositoryUrl?: string;
    handoffPath?: string;
  };
};

export async function runShip(options: ShipOptions): Promise<ShipResult> {
  const cwd = options.cwd ?? process.cwd();

  if (options.allowRiskAcceptance && (!options.riskReason || !options.riskApprover)) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      message: "--allow-risk-acceptance requires --risk-reason and --risk-approver",
      details: {}
    };
  }

  const doctor = await runDoctor({
    cwd,
    githubAuthMode: options.auth ?? "auto"
  });

  const existingState = options.resume ? await loadShipState(cwd) : null;
  const state = existingState ?? createInitialState();

  await persistState(cwd, state);

  const manifest = await loadManifest(cwd);
  let qualityDetail: unknown = manifest?.quality;
  let securityDetail: unknown = manifest?.security;

  if (!shouldSkipStep(state, "quality", Boolean(options.resume))) {
    const quality = await runQualityGate({ cwd });
    qualityDetail = quality.report;

    updateStep(state, "quality", quality.report.ok ? "passed" : "failed", quality.report.ok
      ? "quality gate passed"
      : "quality gate failed");
    await persistState(cwd, state);

    if (!quality.report.ok) {
      return {
        ok: false,
        exitCode: quality.exitCode,
        message: "ship stopped at quality gate",
        details: {
          doctor,
          quality: quality.report
        }
      };
    }
  }

  if (!shouldSkipStep(state, "security", Boolean(options.resume))) {
    const security = await runSecurityGate({
      cwd,
      profile: options.profile ?? "baseline",
      sarif: true
    });
    securityDetail = security.report;

    const bypassedSecurity =
      options.allowRiskAcceptance &&
      options.riskReason &&
      options.riskApprover &&
      security.exitCode === EXIT_CODES.SECURITY_GATE_FAILURE;

    if (bypassedSecurity) {
      const approver = options.riskApprover as string;
      const reason = options.riskReason as string;
      await writeRiskAcceptanceLog(cwd, {
        approver,
        reason,
        timestamp: new Date().toISOString(),
        decision: security.report.decision,
        findings: security.report.findings
      });
    }

    updateStep(
      state,
      "security",
      security.report.ok || bypassedSecurity ? "passed" : "failed",
      security.report.ok
        ? "security gate passed"
        : bypassedSecurity
          ? "security gate bypassed with explicit risk acceptance"
          : "security gate failed"
    );
    await persistState(cwd, state);

    if (!security.report.ok && !bypassedSecurity) {
      return {
        ok: false,
        exitCode: security.exitCode,
        message: "ship stopped at security gate",
        details: {
          doctor,
          quality: qualityDetail,
          security: security.report
        }
      };
    }
  }

  let repositoryUrl = state.context.repositoryUrl ?? manifest?.repositoryUrl;

  if (!shouldSkipStep(state, "publish github", Boolean(options.resume))) {
    const owner = options.owner;
    const repo = options.repo;

    if (!owner || !repo) {
      return {
        ok: false,
        exitCode: EXIT_CODES.VALIDATION_ERROR,
        message: "owner and repo are required for publish step",
        details: {
          doctor,
          quality: qualityDetail,
          security: securityDetail
        }
      };
    }

    if (!doctor.capabilities.github.ready) {
      const handoff = await publishGithub({
        owner,
        repo,
        auth: options.auth ?? "auto",
        cwd,
        handoff: true,
        handoffReason: doctor.checks
          .filter((item) => item.status === "fail" && item.name === "github-auth")
          .map((item) => item.message)
          .join(" ")
      });

      updateStep(state, "publish github", "failed", handoff.message);
      if (handoff.handoffPath) {
        state.context.handoffPath = handoff.handoffPath;
      }
      await persistState(cwd, state);

      return {
        ok: false,
        exitCode: EXIT_CODES.HUMAN_ACTION_REQUIRED,
        message: "ship requires human handoff for publish step",
        details: {
          doctor,
          quality: qualityDetail,
          security: securityDetail,
          publish: handoff,
          handoff
        }
      };
    }

    const publish = await publishGithub({
      owner,
      repo,
      auth: options.auth ?? "auto",
      cwd
    });

    updateStep(state, "publish github", publish.ok ? "passed" : "failed", publish.message);
    if (publish.repositoryUrl) {
      state.context.repositoryUrl = publish.repositoryUrl;
    }
    await persistState(cwd, state);

    if (!publish.ok || !publish.repositoryUrl) {
      return {
        ok: false,
        exitCode: publish.exitCode,
        message: "ship stopped at publish step",
        details: {
          doctor,
          quality: qualityDetail,
          security: securityDetail,
          publish
        }
      };
    }

    repositoryUrl = publish.repositoryUrl;

    if (manifest) {
      manifest.repositoryUrl = publish.repositoryUrl;
      if (qualityDetail) {
        manifest.quality = qualityDetail as any;
      }
      if (securityDetail) {
        manifest.security = securityDetail as any;
      }
      await saveManifest(manifest, cwd);
    }
  }

  if (!repositoryUrl) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      message: "Unable to determine repository URL for submit step. Provide --owner/--repo or ensure manifest has repositoryUrl.",
      details: {
        doctor,
        quality: qualityDetail,
        security: securityDetail
      }
    };
  }

  if (!shouldSkipStep(state, "submit", Boolean(options.resume))) {
    if (!process.env.OPNDOG_TOKEN) {
      const submitHandoff = await writeSubmitHandoff(cwd, repositoryUrl);

      updateStep(
        state,
        "submit",
        "failed",
        "OPNDOG_TOKEN is missing. Use .opndog/submit.sh to finish submission."
      );
      state.context.handoffPath = submitHandoff.submitScriptPath;
      await persistState(cwd, state);

      return {
        ok: false,
        exitCode: EXIT_CODES.HUMAN_ACTION_REQUIRED,
        message: "ship requires human handoff for submit step",
        details: {
          doctor,
          quality: qualityDetail,
          security: securityDetail,
          handoff: submitHandoff
        }
      };
    }

    const submitArgs = {
      cwd,
      fromManifest: true,
      repoUrl: repositoryUrl,
      status: "project"
    } as const;

    const submit = await runSubmit({
      ...submitArgs,
      ...(options.title ? { title: options.title } : {}),
      ...(options.description ? { description: options.description } : {}),
      ...(options.tags ? { tags: options.tags } : {})
    });

    updateStep(state, "submit", submit.ok ? "passed" : "failed", submit.message);
    await persistState(cwd, state);

    return {
      ok: submit.ok,
      exitCode: submit.exitCode,
      message: submit.ok ? "ship completed successfully" : "ship failed at submit step",
      details: {
        doctor,
        quality: qualityDetail,
        security: securityDetail,
        submit
      }
    };
  }

  return {
    ok: true,
    exitCode: EXIT_CODES.SUCCESS,
    message: "ship resume completed; all steps already passed",
    details: {
      doctor,
      quality: qualityDetail,
      security: securityDetail
    }
  };
}

function createInitialState(): ShipState {
  return {
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    steps: [
      { name: "quality", status: "pending", message: "not started" },
      { name: "security", status: "pending", message: "not started" },
      { name: "publish github", status: "pending", message: "not started" },
      { name: "submit", status: "pending", message: "not started" }
    ],
    context: {}
  };
}

function shouldSkipStep(state: ShipState, stepName: StepName, resume: boolean): boolean {
  if (!resume) {
    return false;
  }

  const step = state.steps.find((item) => item.name === stepName);
  return step?.status === "passed";
}

function updateStep(
  state: ShipState,
  stepName: StepName,
  status: StepStatus,
  message: string
): void {
  const step = state.steps.find((item) => item.name === stepName);
  if (!step) {
    return;
  }

  step.status = status;
  step.message = message;
}

async function loadShipState(cwd: string): Promise<ShipState | null> {
  return readJson<ShipState>(path.join(cwd, ".opndog", "ship-state.json"));
}

async function persistState(cwd: string, state: ShipState): Promise<void> {
  state.updatedAt = new Date().toISOString();
  const dir = path.join(cwd, ".opndog");
  await ensureDir(dir);
  await writeJson(path.join(dir, "ship-state.json"), state);
}

async function writeRiskAcceptanceLog(
  cwd: string,
  payload: {
    approver: string;
    reason: string;
    timestamp: string;
    decision: unknown;
    findings: unknown;
  }
): Promise<void> {
  const dir = path.join(cwd, ".opndog");
  await ensureDir(dir);
  await writeJson(path.join(dir, "risk-acceptance-log.json"), payload);
}
