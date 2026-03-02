import type { SecurityReport } from "@opndog/schemas";
import { type ExitCode } from "./exit-codes.js";
import { type SecurityProfile } from "./policy.js";
export type SecurityOptions = {
    cwd?: string;
    profile?: SecurityProfile;
    sarif?: boolean;
};
export type SecurityResult = {
    report: SecurityReport;
    exitCode: ExitCode;
    errors: string[];
};
export declare function runSecurityGate(options?: SecurityOptions): Promise<SecurityResult>;
//# sourceMappingURL=security.d.ts.map