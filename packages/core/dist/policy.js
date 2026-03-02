export function evaluateSecurityPolicy(findings, profile) {
    const criticalCount = findings.filter((item) => item.severity === "critical").length;
    const highRuntimeCount = findings.filter((item) => item.severity === "high" && item.runtimeDependency).length;
    const highTotalCount = findings.filter((item) => item.severity === "high").length;
    const mediumUnacceptedCount = findings.filter((item) => item.severity === "medium" && !item.acceptedRisk).length;
    if (criticalCount > 0) {
        return {
            passed: false,
            reason: "Critical vulnerabilities present",
            criticalCount,
            highRuntimeCount,
            mediumUnacceptedCount
        };
    }
    if (profile === "strict" && highTotalCount > 0) {
        return {
            passed: false,
            reason: "High vulnerabilities are blocked in strict profile",
            criticalCount,
            highRuntimeCount,
            mediumUnacceptedCount
        };
    }
    if (profile === "baseline" && highRuntimeCount > 0) {
        return {
            passed: false,
            reason: "High runtime dependency vulnerabilities present",
            criticalCount,
            highRuntimeCount,
            mediumUnacceptedCount
        };
    }
    if (mediumUnacceptedCount > 0) {
        return {
            passed: false,
            reason: "Medium findings require explicit risk acceptance",
            criticalCount,
            highRuntimeCount,
            mediumUnacceptedCount
        };
    }
    return {
        passed: true,
        reason: "Security policy gate passed",
        criticalCount,
        highRuntimeCount,
        mediumUnacceptedCount
    };
}
//# sourceMappingURL=policy.js.map