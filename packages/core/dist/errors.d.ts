import type { ExitCode } from "./exit-codes.js";
export declare class OpndogError extends Error {
    readonly exitCode: ExitCode;
    constructor(message: string, exitCode?: ExitCode);
}
//# sourceMappingURL=errors.d.ts.map