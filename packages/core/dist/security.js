import fs from "node:fs/promises";
import path from "node:path";
import { EXIT_CODES } from "./exit-codes.js";
import { ensureDir, readJson, writeJson } from "./io.js";
import { evaluateSecurityPolicy } from "./policy.js";
import { execCmd } from "./process.js";
export async function runSecurityGate(options = {}) {
    const cwd = options.cwd ?? process.cwd();
    const profile = options.profile ?? "baseline";
    const errors = [];
    const findings = [];
    const depScan = await scanDependencyAudit(cwd);
    findings.push(...depScan.findings);
    errors.push(...depScan.errors);
    const secretScan = await scanSecretPatterns(cwd);
    findings.push(...secretScan);
    const acceptedFindingIds = await loadAcceptedFindingIds(cwd);
    for (const finding of findings) {
        if (acceptedFindingIds.has(finding.id)) {
            finding.acceptedRisk = true;
        }
    }
    const decision = evaluateSecurityPolicy(findings, profile);
    const reportsDir = path.join(cwd, "reports");
    await ensureDir(reportsDir);
    const summaryPath = path.join(reportsDir, "security-summary.json");
    const sbomPath = path.join(reportsDir, "sbom.spdx.json");
    const sarifPath = path.join(reportsDir, "security.sarif");
    await writeJson(summaryPath, {
        profile,
        findings,
        decision,
        timestamp: new Date().toISOString()
    });
    await writeJson(sbomPath, await generateSbom(cwd));
    if (options.sarif) {
        await writeJson(sarifPath, toSarif(findings));
    }
    const report = {
        ok: decision.passed,
        profile,
        findings,
        decision,
        artifacts: {
            summaryPath,
            sarifPath: options.sarif ? sarifPath : undefined,
            sbomPath
        },
        timestamp: new Date().toISOString()
    };
    const exitCode = errors.length > 0
        ? EXIT_CODES.EXTERNAL_FAILURE
        : decision.passed
            ? EXIT_CODES.SUCCESS
            : EXIT_CODES.SECURITY_GATE_FAILURE;
    return {
        report,
        exitCode,
        errors
    };
}
async function scanDependencyAudit(cwd) {
    const manager = await detectPackageManager(cwd);
    try {
        const result = await execCmd(manager, ["audit", "--json"], cwd);
        const raw = result.stdout.trim() || result.stderr.trim();
        if (!raw) {
            return { findings: [], errors: [] };
        }
        const parsed = JSON.parse(raw);
        return {
            findings: extractAuditFindings(parsed),
            errors: []
        };
    }
    catch (error) {
        return {
            findings: [],
            errors: [`Dependency audit failed: ${String(error)}`]
        };
    }
}
function extractAuditFindings(payload) {
    if (payload.vulnerabilities && typeof payload.vulnerabilities === "object") {
        return extractVulnObject(payload.vulnerabilities);
    }
    if (payload.advisories && typeof payload.advisories === "object") {
        const advisories = payload.advisories;
        return Object.entries(advisories).map(([id, advisory]) => ({
            id: `npm-advisory-${id}`,
            source: "npm-audit",
            severity: normalizeSeverity(advisory.severity),
            title: advisory.title ?? `Advisory ${id}`,
            description: advisory.overview,
            component: advisory.module_name,
            runtimeDependency: true,
            acceptedRisk: false
        }));
    }
    return [];
}
function extractVulnObject(vulnerabilities) {
    const findings = [];
    for (const [dependency, value] of Object.entries(vulnerabilities)) {
        if (!value || typeof value !== "object") {
            continue;
        }
        const vuln = value;
        const via = Array.isArray(vuln.via) ? vuln.via : [];
        const viaObj = via.find((item) => typeof item === "object");
        const id = viaObj?.source ? `npm-advisory-${viaObj.source}` : `npm-vuln-${dependency}`;
        findings.push({
            id,
            source: "npm-audit",
            severity: normalizeSeverity(viaObj?.severity ?? vuln.severity),
            title: viaObj?.title ?? vuln.title ?? `Vulnerability in ${dependency}`,
            component: dependency,
            runtimeDependency: vuln.isDirect ?? true,
            acceptedRisk: false
        });
    }
    return findings;
}
function normalizeSeverity(value) {
    if (value === "critical")
        return "critical";
    if (value === "high")
        return "high";
    if (value === "moderate" || value === "medium")
        return "medium";
    if (value === "low")
        return "low";
    return "info";
}
async function scanSecretPatterns(cwd) {
    const findings = [];
    const files = await listTextFiles(cwd);
    const patterns = [
        {
            id: "secret-aws-access-key",
            pattern: /AKIA[0-9A-Z]{16}/,
            title: "Potential AWS access key"
        },
        {
            id: "secret-private-key",
            pattern: /-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----/,
            title: "Potential private key in repository"
        },
        {
            id: "secret-generic-token",
            pattern: /(api[_-]?key|token|secret)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}/i,
            title: "Potential embedded secret token"
        }
    ];
    for (const file of files) {
        const content = await fs.readFile(file, "utf8");
        for (const pattern of patterns) {
            if (pattern.pattern.test(content)) {
                findings.push({
                    id: `${pattern.id}:${path.relative(cwd, file)}`,
                    source: "secret-scan",
                    severity: "high",
                    title: pattern.title,
                    description: `Matched in ${path.relative(cwd, file)}`,
                    component: path.relative(cwd, file),
                    runtimeDependency: false,
                    acceptedRisk: false
                });
            }
        }
    }
    return findings;
}
async function listTextFiles(root) {
    const queue = [root];
    const files = [];
    const ignoreDirs = new Set([".git", "node_modules", "dist", "coverage", "playwright-report", "test-results"]);
    const ignoreExtensions = new Set([".png", ".jpg", ".jpeg", ".gif", ".pdf", ".zip", ".ico", ".woff", ".woff2"]);
    while (queue.length > 0) {
        const current = queue.shift();
        if (!current) {
            continue;
        }
        const entries = await fs.readdir(current, { withFileTypes: true });
        for (const entry of entries) {
            if (ignoreDirs.has(entry.name)) {
                continue;
            }
            const fullPath = path.join(current, entry.name);
            if (entry.isDirectory()) {
                queue.push(fullPath);
            }
            else if (entry.isFile()) {
                if (!ignoreExtensions.has(path.extname(entry.name))) {
                    files.push(fullPath);
                }
            }
        }
    }
    return files;
}
async function loadAcceptedFindingIds(cwd) {
    const accepted = await readJson(path.join(cwd, "docs", "risk-acceptance.json"));
    return new Set(accepted?.acceptedFindingIds ?? []);
}
async function generateSbom(cwd) {
    const pkg = await readJson(path.join(cwd, "package.json"));
    const dependencies = Object.entries({
        ...(pkg?.dependencies ?? {}),
        ...(pkg?.devDependencies ?? {})
    }).map(([name, version]) => ({
        name,
        version
    }));
    return {
        spdxVersion: "SPDX-2.3",
        dataLicense: "CC0-1.0",
        SPDXID: "SPDXRef-DOCUMENT",
        name: pkg?.name ?? path.basename(cwd),
        documentNamespace: `https://opn.dog/spdx/${encodeURIComponent(pkg?.name ?? path.basename(cwd))}`,
        creationInfo: {
            created: new Date().toISOString(),
            creators: ["Tool: opndog-security"]
        },
        packages: dependencies
    };
}
function toSarif(findings) {
    return {
        version: "2.1.0",
        $schema: "https://json.schemastore.org/sarif-2.1.0.json",
        runs: [
            {
                tool: {
                    driver: {
                        name: "opndog-security",
                        informationUri: "https://opn.dog",
                        rules: findings.map((finding) => ({
                            id: finding.id,
                            name: finding.title,
                            shortDescription: { text: finding.title },
                            properties: {
                                severity: finding.severity
                            }
                        }))
                    }
                },
                results: findings.map((finding) => ({
                    ruleId: finding.id,
                    level: sarifLevel(finding.severity),
                    message: { text: finding.description ?? finding.title },
                    locations: finding.component
                        ? [
                            {
                                physicalLocation: {
                                    artifactLocation: { uri: finding.component }
                                }
                            }
                        ]
                        : undefined
                }))
            }
        ]
    };
}
function sarifLevel(severity) {
    if (severity === "critical" || severity === "high") {
        return "error";
    }
    if (severity === "medium" || severity === "low") {
        return "warning";
    }
    return "note";
}
async function detectPackageManager(cwd) {
    const pnpmLock = path.join(cwd, "pnpm-lock.yaml");
    const npmLock = path.join(cwd, "package-lock.json");
    if (await exists(pnpmLock)) {
        return "pnpm";
    }
    if (await exists(npmLock)) {
        return "npm";
    }
    return "npm";
}
async function exists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=security.js.map