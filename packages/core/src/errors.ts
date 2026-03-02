import type { ExitCode } from "./exit-codes.js";
import { EXIT_CODES } from "./exit-codes.js";

export class OpndogError extends Error {
  readonly exitCode: ExitCode;

  constructor(message: string, exitCode: ExitCode = EXIT_CODES.EXTERNAL_FAILURE) {
    super(message);
    this.name = "OpndogError";
    this.exitCode = exitCode;
  }
}
