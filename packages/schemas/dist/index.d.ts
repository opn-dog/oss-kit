import { z } from "zod";
export declare const exitCodeSchema: z.ZodUnion<[z.ZodLiteral<0>, z.ZodLiteral<2>, z.ZodLiteral<3>, z.ZodLiteral<4>, z.ZodLiteral<5>, z.ZodLiteral<6>, z.ZodLiteral<7>]>;
export declare const commandModeSchema: z.ZodEnum<["human", "agent"]>;
export declare const checkStatusSchema: z.ZodEnum<["pass", "fail", "skip", "error"]>;
export declare const qualityCheckSchema: z.ZodObject<{
    name: z.ZodString;
    status: z.ZodEnum<["pass", "fail", "skip", "error"]>;
    durationMs: z.ZodOptional<z.ZodNumber>;
    output: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    status: "pass" | "fail" | "skip" | "error";
    name: string;
    durationMs?: number | undefined;
    output?: string | undefined;
}, {
    status: "pass" | "fail" | "skip" | "error";
    name: string;
    durationMs?: number | undefined;
    output?: string | undefined;
}>;
export declare const coverageSchema: z.ZodObject<{
    global: z.ZodNumber;
    criticalPaths: z.ZodNumber;
    securityModules: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    global: number;
    criticalPaths: number;
    securityModules: number;
}, {
    global: number;
    criticalPaths: number;
    securityModules: number;
}>;
export declare const qualityReportSchema: z.ZodObject<{
    ok: z.ZodBoolean;
    checks: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        status: z.ZodEnum<["pass", "fail", "skip", "error"]>;
        durationMs: z.ZodOptional<z.ZodNumber>;
        output: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        status: "pass" | "fail" | "skip" | "error";
        name: string;
        durationMs?: number | undefined;
        output?: string | undefined;
    }, {
        status: "pass" | "fail" | "skip" | "error";
        name: string;
        durationMs?: number | undefined;
        output?: string | undefined;
    }>, "many">;
    coverage: z.ZodOptional<z.ZodObject<{
        global: z.ZodNumber;
        criticalPaths: z.ZodNumber;
        securityModules: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        global: number;
        criticalPaths: number;
        securityModules: number;
    }, {
        global: number;
        criticalPaths: number;
        securityModules: number;
    }>>;
    profile: z.ZodDefault<z.ZodEnum<["baseline", "strict"]>>;
    timestamp: z.ZodString;
}, "strip", z.ZodTypeAny, {
    ok: boolean;
    checks: {
        status: "pass" | "fail" | "skip" | "error";
        name: string;
        durationMs?: number | undefined;
        output?: string | undefined;
    }[];
    profile: "baseline" | "strict";
    timestamp: string;
    coverage?: {
        global: number;
        criticalPaths: number;
        securityModules: number;
    } | undefined;
}, {
    ok: boolean;
    checks: {
        status: "pass" | "fail" | "skip" | "error";
        name: string;
        durationMs?: number | undefined;
        output?: string | undefined;
    }[];
    timestamp: string;
    coverage?: {
        global: number;
        criticalPaths: number;
        securityModules: number;
    } | undefined;
    profile?: "baseline" | "strict" | undefined;
}>;
export declare const severitySchema: z.ZodEnum<["critical", "high", "medium", "low", "info"]>;
export declare const securityFindingSchema: z.ZodObject<{
    id: z.ZodString;
    source: z.ZodString;
    severity: z.ZodEnum<["critical", "high", "medium", "low", "info"]>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    component: z.ZodOptional<z.ZodString>;
    runtimeDependency: z.ZodDefault<z.ZodBoolean>;
    acceptedRisk: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    id: string;
    source: string;
    severity: "critical" | "high" | "medium" | "low" | "info";
    title: string;
    runtimeDependency: boolean;
    acceptedRisk: boolean;
    description?: string | undefined;
    component?: string | undefined;
}, {
    id: string;
    source: string;
    severity: "critical" | "high" | "medium" | "low" | "info";
    title: string;
    description?: string | undefined;
    component?: string | undefined;
    runtimeDependency?: boolean | undefined;
    acceptedRisk?: boolean | undefined;
}>;
export declare const policyDecisionSchema: z.ZodObject<{
    passed: z.ZodBoolean;
    reason: z.ZodString;
    criticalCount: z.ZodNumber;
    highRuntimeCount: z.ZodNumber;
    mediumUnacceptedCount: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    passed: boolean;
    reason: string;
    criticalCount: number;
    highRuntimeCount: number;
    mediumUnacceptedCount: number;
}, {
    passed: boolean;
    reason: string;
    criticalCount: number;
    highRuntimeCount: number;
    mediumUnacceptedCount: number;
}>;
export declare const securityReportSchema: z.ZodObject<{
    ok: z.ZodBoolean;
    profile: z.ZodEnum<["baseline", "strict"]>;
    findings: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        source: z.ZodString;
        severity: z.ZodEnum<["critical", "high", "medium", "low", "info"]>;
        title: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        component: z.ZodOptional<z.ZodString>;
        runtimeDependency: z.ZodDefault<z.ZodBoolean>;
        acceptedRisk: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        source: string;
        severity: "critical" | "high" | "medium" | "low" | "info";
        title: string;
        runtimeDependency: boolean;
        acceptedRisk: boolean;
        description?: string | undefined;
        component?: string | undefined;
    }, {
        id: string;
        source: string;
        severity: "critical" | "high" | "medium" | "low" | "info";
        title: string;
        description?: string | undefined;
        component?: string | undefined;
        runtimeDependency?: boolean | undefined;
        acceptedRisk?: boolean | undefined;
    }>, "many">;
    decision: z.ZodObject<{
        passed: z.ZodBoolean;
        reason: z.ZodString;
        criticalCount: z.ZodNumber;
        highRuntimeCount: z.ZodNumber;
        mediumUnacceptedCount: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        passed: boolean;
        reason: string;
        criticalCount: number;
        highRuntimeCount: number;
        mediumUnacceptedCount: number;
    }, {
        passed: boolean;
        reason: string;
        criticalCount: number;
        highRuntimeCount: number;
        mediumUnacceptedCount: number;
    }>;
    artifacts: z.ZodObject<{
        summaryPath: z.ZodString;
        sarifPath: z.ZodOptional<z.ZodString>;
        sbomPath: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        summaryPath: string;
        sarifPath?: string | undefined;
        sbomPath?: string | undefined;
    }, {
        summaryPath: string;
        sarifPath?: string | undefined;
        sbomPath?: string | undefined;
    }>;
    timestamp: z.ZodString;
}, "strip", z.ZodTypeAny, {
    ok: boolean;
    profile: "baseline" | "strict";
    timestamp: string;
    findings: {
        id: string;
        source: string;
        severity: "critical" | "high" | "medium" | "low" | "info";
        title: string;
        runtimeDependency: boolean;
        acceptedRisk: boolean;
        description?: string | undefined;
        component?: string | undefined;
    }[];
    decision: {
        passed: boolean;
        reason: string;
        criticalCount: number;
        highRuntimeCount: number;
        mediumUnacceptedCount: number;
    };
    artifacts: {
        summaryPath: string;
        sarifPath?: string | undefined;
        sbomPath?: string | undefined;
    };
}, {
    ok: boolean;
    profile: "baseline" | "strict";
    timestamp: string;
    findings: {
        id: string;
        source: string;
        severity: "critical" | "high" | "medium" | "low" | "info";
        title: string;
        description?: string | undefined;
        component?: string | undefined;
        runtimeDependency?: boolean | undefined;
        acceptedRisk?: boolean | undefined;
    }[];
    decision: {
        passed: boolean;
        reason: string;
        criticalCount: number;
        highRuntimeCount: number;
        mediumUnacceptedCount: number;
    };
    artifacts: {
        summaryPath: string;
        sarifPath?: string | undefined;
        sbomPath?: string | undefined;
    };
}>;
export declare const commandEnvelopeSchema: z.ZodObject<{
    command: z.ZodString;
    ok: z.ZodBoolean;
    exitCode: z.ZodUnion<[z.ZodLiteral<0>, z.ZodLiteral<2>, z.ZodLiteral<3>, z.ZodLiteral<4>, z.ZodLiteral<5>, z.ZodLiteral<6>, z.ZodLiteral<7>]>;
    data: z.ZodOptional<z.ZodUnknown>;
    errors: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    timestamp: z.ZodString;
}, "strip", z.ZodTypeAny, {
    ok: boolean;
    timestamp: string;
    command: string;
    exitCode: 0 | 2 | 3 | 4 | 5 | 6 | 7;
    errors: string[];
    data?: unknown;
}, {
    ok: boolean;
    timestamp: string;
    command: string;
    exitCode: 0 | 2 | 3 | 4 | 5 | 6 | 7;
    data?: unknown;
    errors?: string[] | undefined;
}>;
export declare const opndogProjectManifestSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    template: z.ZodEnum<["web-next", "node-api", "ts-lib"]>;
    repositoryUrl: z.ZodOptional<z.ZodString>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    quality: z.ZodOptional<z.ZodUnion<[z.ZodObject<{
        ok: z.ZodBoolean;
        checks: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            status: z.ZodEnum<["pass", "fail", "skip", "error"]>;
            durationMs: z.ZodOptional<z.ZodNumber>;
            output: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            status: "pass" | "fail" | "skip" | "error";
            name: string;
            durationMs?: number | undefined;
            output?: string | undefined;
        }, {
            status: "pass" | "fail" | "skip" | "error";
            name: string;
            durationMs?: number | undefined;
            output?: string | undefined;
        }>, "many">;
        coverage: z.ZodOptional<z.ZodObject<{
            global: z.ZodNumber;
            criticalPaths: z.ZodNumber;
            securityModules: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            global: number;
            criticalPaths: number;
            securityModules: number;
        }, {
            global: number;
            criticalPaths: number;
            securityModules: number;
        }>>;
        profile: z.ZodDefault<z.ZodEnum<["baseline", "strict"]>>;
        timestamp: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ok: boolean;
        checks: {
            status: "pass" | "fail" | "skip" | "error";
            name: string;
            durationMs?: number | undefined;
            output?: string | undefined;
        }[];
        profile: "baseline" | "strict";
        timestamp: string;
        coverage?: {
            global: number;
            criticalPaths: number;
            securityModules: number;
        } | undefined;
    }, {
        ok: boolean;
        checks: {
            status: "pass" | "fail" | "skip" | "error";
            name: string;
            durationMs?: number | undefined;
            output?: string | undefined;
        }[];
        timestamp: string;
        coverage?: {
            global: number;
            criticalPaths: number;
            securityModules: number;
        } | undefined;
        profile?: "baseline" | "strict" | undefined;
    }>, z.ZodNull]>>;
    security: z.ZodOptional<z.ZodUnion<[z.ZodObject<{
        ok: z.ZodBoolean;
        profile: z.ZodEnum<["baseline", "strict"]>;
        findings: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            source: z.ZodString;
            severity: z.ZodEnum<["critical", "high", "medium", "low", "info"]>;
            title: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            component: z.ZodOptional<z.ZodString>;
            runtimeDependency: z.ZodDefault<z.ZodBoolean>;
            acceptedRisk: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            source: string;
            severity: "critical" | "high" | "medium" | "low" | "info";
            title: string;
            runtimeDependency: boolean;
            acceptedRisk: boolean;
            description?: string | undefined;
            component?: string | undefined;
        }, {
            id: string;
            source: string;
            severity: "critical" | "high" | "medium" | "low" | "info";
            title: string;
            description?: string | undefined;
            component?: string | undefined;
            runtimeDependency?: boolean | undefined;
            acceptedRisk?: boolean | undefined;
        }>, "many">;
        decision: z.ZodObject<{
            passed: z.ZodBoolean;
            reason: z.ZodString;
            criticalCount: z.ZodNumber;
            highRuntimeCount: z.ZodNumber;
            mediumUnacceptedCount: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            passed: boolean;
            reason: string;
            criticalCount: number;
            highRuntimeCount: number;
            mediumUnacceptedCount: number;
        }, {
            passed: boolean;
            reason: string;
            criticalCount: number;
            highRuntimeCount: number;
            mediumUnacceptedCount: number;
        }>;
        artifacts: z.ZodObject<{
            summaryPath: z.ZodString;
            sarifPath: z.ZodOptional<z.ZodString>;
            sbomPath: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            summaryPath: string;
            sarifPath?: string | undefined;
            sbomPath?: string | undefined;
        }, {
            summaryPath: string;
            sarifPath?: string | undefined;
            sbomPath?: string | undefined;
        }>;
        timestamp: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ok: boolean;
        profile: "baseline" | "strict";
        timestamp: string;
        findings: {
            id: string;
            source: string;
            severity: "critical" | "high" | "medium" | "low" | "info";
            title: string;
            runtimeDependency: boolean;
            acceptedRisk: boolean;
            description?: string | undefined;
            component?: string | undefined;
        }[];
        decision: {
            passed: boolean;
            reason: string;
            criticalCount: number;
            highRuntimeCount: number;
            mediumUnacceptedCount: number;
        };
        artifacts: {
            summaryPath: string;
            sarifPath?: string | undefined;
            sbomPath?: string | undefined;
        };
    }, {
        ok: boolean;
        profile: "baseline" | "strict";
        timestamp: string;
        findings: {
            id: string;
            source: string;
            severity: "critical" | "high" | "medium" | "low" | "info";
            title: string;
            description?: string | undefined;
            component?: string | undefined;
            runtimeDependency?: boolean | undefined;
            acceptedRisk?: boolean | undefined;
        }[];
        decision: {
            passed: boolean;
            reason: string;
            criticalCount: number;
            highRuntimeCount: number;
            mediumUnacceptedCount: number;
        };
        artifacts: {
            summaryPath: string;
            sarifPath?: string | undefined;
            sbomPath?: string | undefined;
        };
    }>, z.ZodNull]>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    template: "web-next" | "node-api" | "ts-lib";
    tags: string[];
    description?: string | undefined;
    repositoryUrl?: string | undefined;
    quality?: {
        ok: boolean;
        checks: {
            status: "pass" | "fail" | "skip" | "error";
            name: string;
            durationMs?: number | undefined;
            output?: string | undefined;
        }[];
        profile: "baseline" | "strict";
        timestamp: string;
        coverage?: {
            global: number;
            criticalPaths: number;
            securityModules: number;
        } | undefined;
    } | null | undefined;
    security?: {
        ok: boolean;
        profile: "baseline" | "strict";
        timestamp: string;
        findings: {
            id: string;
            source: string;
            severity: "critical" | "high" | "medium" | "low" | "info";
            title: string;
            runtimeDependency: boolean;
            acceptedRisk: boolean;
            description?: string | undefined;
            component?: string | undefined;
        }[];
        decision: {
            passed: boolean;
            reason: string;
            criticalCount: number;
            highRuntimeCount: number;
            mediumUnacceptedCount: number;
        };
        artifacts: {
            summaryPath: string;
            sarifPath?: string | undefined;
            sbomPath?: string | undefined;
        };
    } | null | undefined;
}, {
    name: string;
    template: "web-next" | "node-api" | "ts-lib";
    description?: string | undefined;
    repositoryUrl?: string | undefined;
    tags?: string[] | undefined;
    quality?: {
        ok: boolean;
        checks: {
            status: "pass" | "fail" | "skip" | "error";
            name: string;
            durationMs?: number | undefined;
            output?: string | undefined;
        }[];
        timestamp: string;
        coverage?: {
            global: number;
            criticalPaths: number;
            securityModules: number;
        } | undefined;
        profile?: "baseline" | "strict" | undefined;
    } | null | undefined;
    security?: {
        ok: boolean;
        profile: "baseline" | "strict";
        timestamp: string;
        findings: {
            id: string;
            source: string;
            severity: "critical" | "high" | "medium" | "low" | "info";
            title: string;
            description?: string | undefined;
            component?: string | undefined;
            runtimeDependency?: boolean | undefined;
            acceptedRisk?: boolean | undefined;
        }[];
        decision: {
            passed: boolean;
            reason: string;
            criticalCount: number;
            highRuntimeCount: number;
            mediumUnacceptedCount: number;
        };
        artifacts: {
            summaryPath: string;
            sarifPath?: string | undefined;
            sbomPath?: string | undefined;
        };
    } | null | undefined;
}>;
export declare const connectStatusSchema: z.ZodObject<{
    agentId: z.ZodOptional<z.ZodString>;
    state: z.ZodEnum<["pending", "active", "unknown"]>;
    message: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    state: "unknown" | "pending" | "active";
    message?: string | undefined;
    agentId?: string | undefined;
}, {
    state: "unknown" | "pending" | "active";
    message?: string | undefined;
    agentId?: string | undefined;
}>;
export type ExitCode = z.infer<typeof exitCodeSchema>;
export type CommandMode = z.infer<typeof commandModeSchema>;
export type CheckStatus = z.infer<typeof checkStatusSchema>;
export type QualityCheck = z.infer<typeof qualityCheckSchema>;
export type QualityReport = z.infer<typeof qualityReportSchema>;
export type SecurityFinding = z.infer<typeof securityFindingSchema>;
export type SecurityReport = z.infer<typeof securityReportSchema>;
export type PolicyDecision = z.infer<typeof policyDecisionSchema>;
export type CommandEnvelope = z.infer<typeof commandEnvelopeSchema>;
export type OpndogProjectManifest = z.infer<typeof opndogProjectManifestSchema>;
export type ConnectStatus = z.infer<typeof connectStatusSchema>;
//# sourceMappingURL=index.d.ts.map