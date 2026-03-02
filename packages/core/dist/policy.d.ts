import type { PolicyDecision, SecurityFinding } from "@opndog/schemas";
export type SecurityProfile = "baseline" | "strict";
export declare function evaluateSecurityPolicy(findings: SecurityFinding[], profile: SecurityProfile): PolicyDecision;
//# sourceMappingURL=policy.d.ts.map