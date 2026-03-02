import fs from "node:fs/promises";
import path from "node:path";

import { type CommandMode } from "@opndog/schemas";
import { scaffoldTemplate, type TemplateName } from "@opndog/templates";

import { EXIT_CODES, type ExitCode } from "./exit-codes.js";

export type InitOptions = {
  name: string;
  template: TemplateName;
  mode: CommandMode;
  yes: boolean;
  packageManager: "pnpm" | "npm";
  license: string;
  cwd?: string;
};

export type InitResult = {
  ok: boolean;
  exitCode: ExitCode;
  path: string;
  template: TemplateName;
  files: string[];
  message: string;
};

const VALID_NAME = /^[a-zA-Z0-9._-]+$/;

export async function initProject(options: InitOptions): Promise<InitResult> {
  if (!VALID_NAME.test(options.name)) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      path: "",
      template: options.template,
      files: [],
      message: "Invalid project name. Use letters, numbers, dot, underscore or dash."
    };
  }

  const cwd = options.cwd ?? process.cwd();
  const targetPath = path.resolve(cwd, options.name);

  const existing = await safeReaddir(targetPath);
  if (existing.length > 0 && !options.yes) {
    return {
      ok: false,
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      path: targetPath,
      template: options.template,
      files: [],
      message: "Target directory is not empty. Re-run with --yes to continue."
    };
  }

  await fs.mkdir(targetPath, { recursive: true });

  const files = await scaffoldTemplate(targetPath, {
    projectName: options.name,
    template: options.template,
    packageManager: options.packageManager,
    license: options.license,
    mode: options.mode
  });

  return {
    ok: true,
    exitCode: EXIT_CODES.SUCCESS,
    path: targetPath,
    template: options.template,
    files,
    message: `Initialized ${options.template} project at ${targetPath}`
  };
}

async function safeReaddir(dirPath: string): Promise<string[]> {
  try {
    return await fs.readdir(dirPath);
  } catch {
    return [];
  }
}
