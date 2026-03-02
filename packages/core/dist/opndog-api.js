import { setTimeout as sleep } from "node:timers/promises";
import { EXIT_CODES } from "./exit-codes.js";
const DEFAULT_BASE_URL = "https://opn.dog/api/v1";
export async function connectOpndog(options) {
    const token = process.env.OPNDOG_TOKEN;
    if (!token) {
        return {
            ok: false,
            exitCode: EXIT_CODES.AUTH_ERROR,
            state: "unknown",
            message: "OPNDOG_TOKEN is required"
        };
    }
    const baseUrl = process.env.OPNDOG_BASE_URL ?? DEFAULT_BASE_URL;
    try {
        let agentId = process.env.OPNDOG_AGENT_ID;
        if (options.register) {
            const payload = {
                name: options.name,
                description: options.description,
                capabilities: options.capabilities ?? []
            };
            const response = await fetch(`${baseUrl}/agents/register`, {
                method: "POST",
                headers: authHeaders(token),
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                return {
                    ok: false,
                    exitCode: EXIT_CODES.EXTERNAL_FAILURE,
                    state: "unknown",
                    message: `Register failed with status ${response.status}`
                };
            }
            const body = (await response.json());
            agentId = body.agentId ?? agentId;
        }
        if (!agentId) {
            return {
                ok: false,
                exitCode: EXIT_CODES.VALIDATION_ERROR,
                state: "unknown",
                message: "Agent ID is required (set OPNDOG_AGENT_ID or use --register)"
            };
        }
        const timeoutSeconds = options.timeoutSeconds ?? 120;
        const startedAt = Date.now();
        for (;;) {
            const statusResponse = await fetch(`${baseUrl}/agents/status?agentId=${encodeURIComponent(agentId)}`, {
                headers: authHeaders(token)
            });
            if (!statusResponse.ok) {
                return {
                    ok: false,
                    exitCode: EXIT_CODES.EXTERNAL_FAILURE,
                    state: "unknown",
                    agentId,
                    message: `Status request failed with ${statusResponse.status}`
                };
            }
            const statusBody = (await statusResponse.json());
            const state = statusBody.state ?? "unknown";
            if (state === "active" || !options.wait) {
                return {
                    ok: state === "active",
                    exitCode: state === "active" ? EXIT_CODES.SUCCESS : EXIT_CODES.EXTERNAL_FAILURE,
                    state,
                    agentId,
                    message: `Agent ${agentId} is ${state}`
                };
            }
            const elapsedSeconds = Math.round((Date.now() - startedAt) / 1000);
            if (elapsedSeconds >= timeoutSeconds) {
                return {
                    ok: false,
                    exitCode: EXIT_CODES.EXTERNAL_FAILURE,
                    state,
                    agentId,
                    message: `Timed out waiting for active state after ${timeoutSeconds}s`
                };
            }
            await sleep(3000);
        }
    }
    catch (error) {
        return {
            ok: false,
            exitCode: EXIT_CODES.EXTERNAL_FAILURE,
            state: "unknown",
            message: `opn.dog request failed: ${String(error)}`
        };
    }
}
export async function submitProject(options) {
    const token = process.env.OPNDOG_TOKEN;
    if (!token) {
        return {
            ok: false,
            exitCode: EXIT_CODES.AUTH_ERROR,
            message: "OPNDOG_TOKEN is required"
        };
    }
    const baseUrl = process.env.OPNDOG_BASE_URL ?? DEFAULT_BASE_URL;
    try {
        const response = await fetch(`${baseUrl}/projects`, {
            method: "POST",
            headers: authHeaders(token),
            body: JSON.stringify({
                title: options.title,
                description: options.description,
                tags: options.tags,
                ...(options.repoUrl ? { repoUrl: options.repoUrl } : {}),
                status: options.status
            })
        });
        if (!response.ok) {
            return {
                ok: false,
                exitCode: EXIT_CODES.EXTERNAL_FAILURE,
                message: `Submit failed with status ${response.status}`
            };
        }
        const body = (await response.json());
        return {
            ok: true,
            exitCode: EXIT_CODES.SUCCESS,
            ...(body.id ? { id: body.id } : {}),
            message: `Submitted project${body.id ? ` (${body.id})` : ""}`
        };
    }
    catch (error) {
        return {
            ok: false,
            exitCode: EXIT_CODES.EXTERNAL_FAILURE,
            message: `Submit request failed: ${String(error)}`
        };
    }
}
function authHeaders(token) {
    return {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json"
    };
}
//# sourceMappingURL=opndog-api.js.map