import { type ExitCode } from "./exit-codes.js";
import { type GitHubAuthMode } from "./auth.js";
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
export declare function runDoctor(options?: {
    cwd?: string;
    githubAuthMode?: GitHubAuthMode;
}): Promise<DoctorResult>;
//# sourceMappingURL=doctor.d.ts.map