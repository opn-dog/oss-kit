import { type ExitCode } from "./exit-codes.js";
export type OpndogConnectOptions = {
    register?: boolean;
    name?: string;
    description?: string;
    capabilities?: string[];
    wait?: boolean;
    timeoutSeconds?: number;
};
export type OpndogConnectResult = {
    ok: boolean;
    exitCode: ExitCode;
    state: "pending" | "active" | "unknown";
    agentId?: string;
    message: string;
};
export type SubmitProjectOptions = {
    title: string;
    description: string;
    tags: string[];
    repoUrl?: string;
    status: "project" | "draft";
};
export type SubmitProjectResult = {
    ok: boolean;
    exitCode: ExitCode;
    id?: string;
    message: string;
};
export declare function connectOpndog(options: OpndogConnectOptions): Promise<OpndogConnectResult>;
export declare function submitProject(options: SubmitProjectOptions): Promise<SubmitProjectResult>;
//# sourceMappingURL=opndog-api.d.ts.map