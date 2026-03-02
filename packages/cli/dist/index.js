#!/usr/bin/env node
import { Command } from "commander";
import { buildEnvelope, runDoctor, initProject, printEnvelope, publishGithub, runConnect, runQualityGate, runSecurityGate, runShip, runSubmit, EXIT_CODES } from "@opndog/core";
const program = new Command();
program
    .name("opndog")
    .description("Security-first OSS scaffold and ship CLI")
    .version("0.1.0");
program
    .command("doctor")
    .option("--json", "machine-readable output", false)
    .option("--auth <mode>", "auto | token | gh | device", "auto")
    .action(async (options) => {
    await runCommand("doctor", Boolean(options.json), async () => {
        const result = await runDoctor({
            githubAuthMode: options.auth
        });
        return {
            ok: result.ok,
            exitCode: result.exitCode,
            data: result,
            errors: result.ok ? [] : [result.message]
        };
    });
});
program
    .command("init")
    .argument("<name>")
    .option("--template <template>", "web-next | node-api | ts-lib", "web-next")
    .option("--mode <mode>", "human | agent", "human")
    .option("--yes", "skip confirmation checks", false)
    .option("--json", "machine-readable output", false)
    .option("--pm <pm>", "pnpm | npm", "pnpm")
    .option("--license <license>", "project license", "MIT")
    .action(async (name, options) => {
    await runCommand("init", Boolean(options.json), async () => {
        const result = await initProject({
            name,
            template: options.template,
            mode: options.mode,
            yes: Boolean(options.yes),
            packageManager: options.pm,
            license: options.license
        });
        return {
            ok: result.ok,
            exitCode: result.exitCode,
            data: result,
            errors: result.ok ? [] : [result.message]
        };
    });
});
program
    .command("quality")
    .option("--json", "machine-readable output", false)
    .option("--ci", "ci mode", false)
    .option("--fail-fast", "stop on first failure", false)
    .action(async (options) => {
    await runCommand("quality", Boolean(options.json), async () => {
        const result = await runQualityGate({
            failFast: Boolean(options.failFast)
        });
        return {
            ok: result.report.ok,
            exitCode: result.exitCode,
            data: result.report,
            errors: result.report.ok ? [] : ["Quality gate failed"]
        };
    });
});
program
    .command("security")
    .option("--json", "machine-readable output", false)
    .option("--sarif", "generate SARIF report", false)
    .option("--strict", "alias for --profile strict", false)
    .option("--profile <profile>", "baseline | strict", "baseline")
    .action(async (options) => {
    await runCommand("security", Boolean(options.json), async () => {
        const profile = options.strict ? "strict" : options.profile;
        const result = await runSecurityGate({
            profile,
            sarif: Boolean(options.sarif)
        });
        return {
            ok: result.report.ok,
            exitCode: result.exitCode,
            data: result.report,
            errors: result.errors
        };
    });
});
const publish = program.command("publish");
publish
    .command("github")
    .requiredOption("--owner <owner>", "GitHub owner")
    .requiredOption("--repo <repo>", "GitHub repository name")
    .option("--auth <mode>", "auto | token | gh | device", "auto")
    .option("--handoff", "generate human handoff artifacts instead of publishing directly", false)
    .option("--json", "machine-readable output", false)
    .action(async (options) => {
    await runCommand("publish github", Boolean(options.json), async () => {
        const result = await publishGithub({
            owner: options.owner,
            repo: options.repo,
            auth: options.auth,
            handoff: Boolean(options.handoff)
        });
        return {
            ok: result.ok,
            exitCode: result.exitCode,
            data: result,
            errors: result.ok ? [] : [result.message]
        };
    });
});
const connect = program.command("connect");
connect
    .command("opndog")
    .option("--register", "register agent", false)
    .option("--name <name>", "agent name")
    .option("--description <description>", "agent description")
    .option("--capabilities <items>", "comma-separated capabilities")
    .option("--wait", "wait until agent is active", false)
    .option("--timeout <seconds>", "wait timeout in seconds", "120")
    .option("--json", "machine-readable output", false)
    .action(async (options) => {
    await runCommand("connect opndog", Boolean(options.json), async () => {
        const result = await runConnect({
            register: Boolean(options.register),
            name: options.name,
            description: options.description,
            capabilities: splitCsv(options.capabilities),
            wait: Boolean(options.wait),
            timeout: Number(options.timeout)
        });
        return {
            ok: result.ok,
            exitCode: result.exitCode,
            data: result,
            errors: result.ok ? [] : [result.message]
        };
    });
});
program
    .command("submit")
    .option("--title <title>", "project title")
    .option("--description <description>", "project description")
    .option("--tags <tags>", "comma-separated tags")
    .option("--repo-url <url>", "GitHub repository URL")
    .option("--status <status>", "submission status: project | draft", "project")
    .option("--from-manifest", "read metadata from opndog.json", false)
    .option("--json", "machine-readable output", false)
    .action(async (options) => {
    await runCommand("submit", Boolean(options.json), async () => {
        const result = await runSubmit({
            title: options.title,
            description: options.description,
            tags: splitCsv(options.tags),
            repoUrl: options.repoUrl,
            status: options.status,
            fromManifest: Boolean(options.fromManifest)
        });
        return {
            ok: result.ok,
            exitCode: result.exitCode,
            data: result,
            errors: result.ok ? [] : [result.message]
        };
    });
});
program
    .command("ship")
    .option("--owner <owner>", "GitHub owner")
    .option("--repo <repo>", "GitHub repository")
    .option("--non-interactive", "non-interactive mode", false)
    .option("--json", "machine-readable output", false)
    .option("--profile <profile>", "baseline | strict", "baseline")
    .option("--auth <mode>", "auto | token | gh | device", "auto")
    .option("--resume", "resume from .opndog/ship-state.json", false)
    .option("--allow-risk-acceptance", "allow risk acceptance workflow", false)
    .option("--risk-reason <text>", "risk acceptance reason")
    .option("--risk-approver <text>", "risk acceptance approver")
    .option("--title <title>", "submission title")
    .option("--description <description>", "submission description")
    .option("--tags <tags>", "comma-separated tags")
    .action(async (options) => {
    await runCommand("ship", Boolean(options.json), async () => {
        const result = await runShip({
            profile: options.profile,
            owner: options.owner,
            repo: options.repo,
            auth: options.auth,
            allowRiskAcceptance: Boolean(options.allowRiskAcceptance),
            riskReason: options.riskReason,
            riskApprover: options.riskApprover,
            title: options.title,
            description: options.description,
            tags: splitCsv(options.tags),
            resume: Boolean(options.resume)
        });
        return {
            ok: result.ok,
            exitCode: result.exitCode,
            data: result,
            errors: result.ok ? [] : [result.message]
        };
    });
});
program.parseAsync(process.argv).catch((error) => {
    const envelope = buildEnvelope({
        command: "global",
        ok: false,
        exitCode: EXIT_CODES.EXTERNAL_FAILURE,
        errors: [String(error)]
    });
    printEnvelope(envelope, true);
    process.exit(EXIT_CODES.EXTERNAL_FAILURE);
});
function splitCsv(value) {
    if (!value) {
        return [];
    }
    return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}
async function runCommand(commandName, json, handler) {
    const result = await handler();
    const envelope = buildEnvelope({
        command: commandName,
        ok: result.ok,
        exitCode: result.exitCode,
        data: result.data,
        errors: result.errors ?? []
    });
    printEnvelope(envelope, json);
    process.exit(result.exitCode);
}
//# sourceMappingURL=index.js.map