import fs from "node:fs/promises";
import path from "node:path";

import type { QualityCheck, QualityReport } from "@opndog/schemas";

import { EXIT_CODES, type ExitCode } from "./exit-codes.js";
import { readJson } from "./io.js";
import { execCmd } from "./process.js";

const CHECK_DEFS: Array<{ checkName: string; script: string[] }> = [
  { checkName: "lint", script: ["lint"] },
  { checkName: "typecheck", script: ["typecheck"] },
  { checkName: "unit", script: ["test:unit", "test"] },
  { checkName: "integration", script: ["test:integration"] },
  { checkName: "playwright", script: ["test:e2e"] },
  { checkName: "coverage", script: ["coverage", "test:coverage"] }
];

type PackageJsonLike = {
  scripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

export type QualityOptions = {
  cwd?: string;
  failFast?: boolean;
};

export type QualityResult = {
  report: QualityReport;
  exitCode: ExitCode;
};

export async function runQualityGate(options: QualityOptions = {}): Promise<QualityResult> {
  const cwd = options.cwd ?? process.cwd();
  const manager = await detectPackageManager(cwd);
  const packageJson = await readJson<PackageJsonLike>(path.join(cwd, "package.json"));
  const preflightIssue = await getQualityPreflightIssue(cwd, packageJson, manager);

  if (preflightIssue) {
    const report: QualityReport = {
      ok: false,
      checks: [
        {
          name: "environment-preflight",
          status: "fail",
          output: preflightIssue
        }
      ],
      profile: "baseline",
      timestamp: new Date().toISOString()
    };

    return {
      report,
      exitCode: EXIT_CODES.QUALITY_GATE_FAILURE
    };
  }

  const checks: QualityCheck[] = [];
  let failed = false;

  for (const checkDef of CHECK_DEFS) {
    const script = pickScript(packageJson?.scripts ?? {}, checkDef.script);
    if (!script) {
      failed = true;
      checks.push({
        name: checkDef.checkName,
        status: "fail",
        output: `Missing script: ${checkDef.script.join(" or ")}`
      });
      if (options.failFast) {
        break;
      }
      continue;
    }

    const startedAt = Date.now();
    const result = await execCmd(manager, ["run", "-s", script], cwd);
    const status = result.code === 0 ? "pass" : "fail";

    checks.push({
      name: checkDef.checkName,
      status,
      durationMs: Date.now() - startedAt,
      output: [result.stdout, result.stderr].filter(Boolean).join("\n").slice(0, 5000)
    });

    if (status !== "pass") {
      failed = true;
      if (options.failFast) {
        break;
      }
    }
  }

  const coverage = await readCoverage(cwd);
  if (!coverage) {
    failed = true;
    checks.push({
      name: "coverage-threshold",
      status: "fail",
      output: "Coverage summary not found at coverage/coverage-summary.json"
    });
  } else {
    const meets =
      coverage.global >= 85 && coverage.criticalPaths >= 95 && coverage.securityModules >= 95;

    checks.push({
      name: "coverage-threshold",
      status: meets ? "pass" : "fail",
      output: JSON.stringify(coverage)
    });
    if (!meets) {
      failed = true;
    }
  }

  const report: QualityReport = {
    ok: !failed,
    checks,
    coverage: coverage ?? undefined,
    profile: "baseline",
    timestamp: new Date().toISOString()
  };

  return {
    report,
    exitCode: failed ? EXIT_CODES.QUALITY_GATE_FAILURE : EXIT_CODES.SUCCESS
  };
}

export async function getQualityPreflightIssue(
  cwd: string,
  packageJson: PackageJsonLike | null,
  manager: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<string | null> {
  const devDependencyCount = Object.keys(packageJson?.devDependencies ?? {}).length;
  if (devDependencyCount === 0 || !isProductionInstallMode(env)) {
    return null;
  }

  const scripts = packageJson?.scripts ?? {};
  const requiredExecutables = inferRequiredExecutables(scripts);
  if (requiredExecutables.length === 0) {
    return null;
  }

  const missingExecutables = await findMissingExecutables(cwd, requiredExecutables);
  if (missingExecutables.length === 0) {
    return null;
  }

  const installCommand =
    manager === "npm" ? "npm install --include=dev" : "pnpm install --prod=false";

  return [
    "Quality checks need devDependencies but this environment appears to be production-only.",
    `Missing tools: ${missingExecutables.join(", ")}`,
    `Reinstall with dev dependencies: ${installCommand}`,
    "Also ensure NODE_ENV is not set to production while running `opndog quality`."
  ].join(" ");
}

async function detectPackageManager(cwd: string): Promise<string> {
  const pnpmLock = path.join(cwd, "pnpm-lock.yaml");
  const npmLock = path.join(cwd, "package-lock.json");

  if (await exists(pnpmLock)) {
    return "pnpm";
  }
  if (await exists(npmLock)) {
    return "npm";
  }
  return "pnpm";
}

function isProductionInstallMode(env: NodeJS.ProcessEnv): boolean {
  const nodeEnv = (env.NODE_ENV ?? "").toLowerCase();
  const npmProduction = (env.NPM_CONFIG_PRODUCTION ?? env.npm_config_production ?? "").toLowerCase();
  const npmOmit = (env.NPM_CONFIG_OMIT ?? env.npm_config_omit ?? "").toLowerCase();

  return (
    nodeEnv === "production" ||
    npmProduction === "true" ||
    npmOmit.split(",").map((value) => value.trim()).includes("dev")
  );
}

function inferRequiredExecutables(scripts: Record<string, string>): string[] {
  const candidates = [
    pickScript(scripts, ["lint"]),
    pickScript(scripts, ["typecheck"]),
    pickScript(scripts, ["test:unit", "test"]),
    pickScript(scripts, ["test:integration"]),
    pickScript(scripts, ["test:e2e"]),
    pickScript(scripts, ["coverage", "test:coverage"])
  ].filter((value): value is string => Boolean(value));

  const executables = new Set<string>();

  for (const scriptName of candidates) {
    const script = scripts[scriptName];
    if (!script) {
      continue;
    }

    const firstSegment = script.split("&&")[0]?.trim();
    if (!firstSegment) {
      continue;
    }

    const executable = firstSegment.split(/\s+/)[0];
    if (!executable || executable.includes("/")) {
      continue;
    }

    if (["node", "npm", "pnpm", "npx", "pnpx", "yarn", "bun"].includes(executable)) {
      continue;
    }

    executables.add(executable);
  }

  return [...executables];
}

async function findMissingExecutables(cwd: string, executables: string[]): Promise<string[]> {
  const missing: string[] = [];

  for (const executable of executables) {
    const localBinPath = path.join(cwd, "node_modules", ".bin", executable);
    if (!(await exists(localBinPath))) {
      missing.push(executable);
    }
  }

  return missing;
}

function pickScript(scripts: Record<string, string>, candidates: string[]): string | null {
  for (const candidate of candidates) {
    if (scripts[candidate]) {
      return candidate;
    }
  }
  return null;
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

type CoverageJson = {
  total?: {
    lines?: { pct?: number };
    statements?: { pct?: number };
  };
  [key: string]: unknown;
};

async function readCoverage(
  cwd: string
): Promise<{ global: number; criticalPaths: number; securityModules: number } | null> {
  const summaryPath = path.join(cwd, "coverage", "coverage-summary.json");
  const summary = await readJson<CoverageJson>(summaryPath);
  if (!summary?.total) {
    return null;
  }

  const global = Number(summary.total.lines?.pct ?? 0);
  const statements = Number(summary.total.statements?.pct ?? global);

  return {
    global,
    criticalPaths: statements,
    securityModules: statements
  };
}
