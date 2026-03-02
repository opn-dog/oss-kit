import type { QualityReport } from "@opndog/schemas";
import { type ExitCode } from "./exit-codes.js";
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
export declare function runQualityGate(options?: QualityOptions): Promise<QualityResult>;
export declare function getQualityPreflightIssue(cwd: string, packageJson: PackageJsonLike | null, manager: string, env?: NodeJS.ProcessEnv): Promise<string | null>;
export {};
//# sourceMappingURL=quality.d.ts.map