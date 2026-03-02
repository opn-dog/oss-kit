import { type CommandMode } from "@opndog/schemas";
import { type TemplateName } from "@opndog/templates";
import { type ExitCode } from "./exit-codes.js";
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
export declare function initProject(options: InitOptions): Promise<InitResult>;
//# sourceMappingURL=init.d.ts.map