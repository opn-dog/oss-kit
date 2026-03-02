import { type CommandEnvelope } from "@opndog/schemas";
import type { ExitCode } from "./exit-codes.js";
export declare function buildEnvelope(params: {
    command: string;
    ok: boolean;
    exitCode: ExitCode;
    data?: unknown;
    errors?: string[];
}): CommandEnvelope;
export declare function printEnvelope(envelope: CommandEnvelope, json: boolean): void;
//# sourceMappingURL=output.d.ts.map