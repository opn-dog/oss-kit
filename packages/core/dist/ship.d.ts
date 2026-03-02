import type { SecurityProfile } from "./policy.js";
import { type ExitCode } from "./exit-codes.js";
import { type PublishAuthMode } from "./publish-github.js";
export type ShipOptions = {
    cwd?: string;
    profile?: SecurityProfile;
    owner?: string;
    repo?: string;
    auth?: PublishAuthMode;
    allowRiskAcceptance?: boolean;
    riskReason?: string;
    riskApprover?: string;
    title?: string;
    description?: string;
    tags?: string[];
    resume?: boolean;
};
export type ShipResult = {
    ok: boolean;
    exitCode: ExitCode;
    message: string;
    details: {
        doctor?: unknown;
        quality?: unknown;
        security?: unknown;
        publish?: unknown;
        submit?: unknown;
        handoff?: unknown;
    };
};
export declare function runShip(options: ShipOptions): Promise<ShipResult>;
//# sourceMappingURL=ship.d.ts.map