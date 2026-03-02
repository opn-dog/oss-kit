import { type ExitCode } from "./exit-codes.js";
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
export declare function runSubmit(options: SubmitOptions): Promise<SubmitResult>;
export declare function isValidGithubRepoUrl(value: string): boolean;
export declare function runConnect(args: {
    register?: boolean;
    name?: string;
    description?: string;
    capabilities?: string[];
    wait?: boolean;
    timeout?: number;
}): Promise<{
    ok: boolean;
    exitCode: ExitCode;
    message: string;
    state: string;
    agentId?: string;
}>;
//# sourceMappingURL=submit.d.ts.map