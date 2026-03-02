import { execCmd } from "./process.js";
export async function detectGitHubAuthState(requestedMode, cwd = process.cwd(), env = process.env) {
    const tokenAvailable = Boolean(env.GITHUB_TOKEN);
    const ghAvailable = await isCommandAvailable("gh", ["--version"], cwd);
    const ghAuthenticated = ghAvailable
        ? await isCommandAvailable("gh", ["auth", "status", "--hostname", "github.com"], cwd)
        : false;
    if (requestedMode === "token") {
        return tokenAvailable
            ? {
                requestedMode,
                resolvedMode: "token",
                tokenAvailable,
                ghAvailable,
                ghAuthenticated,
                ready: true,
                message: "Using GITHUB_TOKEN authentication.",
                remediation: []
            }
            : {
                requestedMode,
                resolvedMode: "none",
                tokenAvailable,
                ghAvailable,
                ghAuthenticated,
                ready: false,
                message: "GITHUB_TOKEN is required for --auth token.",
                remediation: [
                    "Set GITHUB_TOKEN with repo creation permissions.",
                    "Or use --auth gh if GitHub CLI is authenticated.",
                    "Or run with --handoff for human completion."
                ]
            };
    }
    if (requestedMode === "gh") {
        return ghAvailable && ghAuthenticated
            ? {
                requestedMode,
                resolvedMode: "gh",
                tokenAvailable,
                ghAvailable,
                ghAuthenticated,
                ready: true,
                message: "Using authenticated GitHub CLI.",
                remediation: []
            }
            : {
                requestedMode,
                resolvedMode: "none",
                tokenAvailable,
                ghAvailable,
                ghAuthenticated,
                ready: false,
                message: "GitHub CLI is unavailable or not authenticated for --auth gh.",
                remediation: [
                    "Run `gh auth login --web --hostname github.com`.",
                    "Or set GITHUB_TOKEN.",
                    "Or run with --handoff for human completion."
                ]
            };
    }
    if (requestedMode === "device") {
        if (ghAvailable && ghAuthenticated) {
            return {
                requestedMode,
                resolvedMode: "gh",
                tokenAvailable,
                ghAvailable,
                ghAuthenticated,
                ready: true,
                message: "GitHub CLI already authenticated; proceeding with gh auth.",
                remediation: []
            };
        }
        return {
            requestedMode,
            resolvedMode: "device",
            tokenAvailable,
            ghAvailable,
            ghAuthenticated,
            ready: false,
            message: "Device login needs human approval in a browser.",
            remediation: [
                "Run `gh auth login --web --hostname github.com`.",
                "Then rerun the publish/ship command.",
                "Or use --handoff for scripted human completion."
            ]
        };
    }
    if (tokenAvailable) {
        return {
            requestedMode,
            resolvedMode: "token",
            tokenAvailable,
            ghAvailable,
            ghAuthenticated,
            ready: true,
            message: "Auto mode selected GITHUB_TOKEN authentication.",
            remediation: []
        };
    }
    if (ghAvailable && ghAuthenticated) {
        return {
            requestedMode,
            resolvedMode: "gh",
            tokenAvailable,
            ghAvailable,
            ghAuthenticated,
            ready: true,
            message: "Auto mode selected GitHub CLI authentication.",
            remediation: []
        };
    }
    return {
        requestedMode,
        resolvedMode: "none",
        tokenAvailable,
        ghAvailable,
        ghAuthenticated,
        ready: false,
        message: "No usable GitHub authentication found in this runtime.",
        remediation: [
            "Set GITHUB_TOKEN.",
            "Or run `gh auth login --web --hostname github.com`.",
            "Or run with --handoff for human completion."
        ]
    };
}
export async function isCommandAvailable(command, args = ["--version"], cwd = process.cwd()) {
    try {
        const result = await execCmd(command, args, cwd);
        return result.code === 0;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=auth.js.map