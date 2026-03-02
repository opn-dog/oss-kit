import { describe, expect, it } from "vitest";

import { connectOpndog, submitProject } from "../../src/opndog-api.js";
import { EXIT_CODES } from "../../src/exit-codes.js";
import { startMockServer } from "../helpers/mock-server.js";
import { withEnv } from "../helpers/fake-bin.js";

describe("opn.dog API integration", () => {
  it("handles register + status + submit flows against a mocked API", async () => {
    const server = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "POST" && url.pathname === "/api/v1/agents/register") {
        return {
          status: 200,
          body: {
            agentId: "agent-active"
          }
        };
      }

      if (request.method === "GET" && url.pathname === "/api/v1/agents/status") {
        return {
          status: 200,
          body: {
            state: "active"
          }
        };
      }

      if (request.method === "POST" && url.pathname === "/api/v1/projects") {
        return {
          status: 200,
          body: {
            id: "project-123"
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const restoreEnv = withEnv({
      OPNDOG_TOKEN: "token-test",
      OPNDOG_BASE_URL: `${server.url}/api/v1`,
      OPNDOG_AGENT_ID: undefined
    });

    try {
      const connectResult = await connectOpndog({
        register: true,
        name: "Test Agent",
        description: "integration",
        capabilities: ["ship"],
        wait: true,
        timeoutSeconds: 5
      });

      expect(connectResult.ok).toBe(true);
      expect(connectResult.exitCode).toBe(EXIT_CODES.SUCCESS);
      expect(connectResult.state).toBe("active");
      expect(connectResult.agentId).toBe("agent-active");

      const submitResult = await submitProject({
        title: "Demo",
        description: "Submission from integration test",
        tags: ["security", "oss"],
        repoUrl: "https://github.com/acme/demo",
        status: "project"
      });

      expect(submitResult.ok).toBe(true);
      expect(submitResult.exitCode).toBe(EXIT_CODES.SUCCESS);
      expect(submitResult.id).toBe("project-123");

      const registerRequest = server.requests.find((item) =>
        item.method === "POST" && item.url.startsWith("/api/v1/agents/register")
      );

      expect(registerRequest).toBeDefined();
      expect(registerRequest?.bodyJson).toEqual({
        name: "Test Agent",
        description: "integration",
        capabilities: ["ship"]
      });

      const submitRequest = server.requests.find((item) =>
        item.method === "POST" && item.url.startsWith("/api/v1/projects")
      );

      expect(submitRequest).toBeDefined();
      expect(submitRequest?.bodyJson).toMatchObject({
        title: "Demo",
        repoUrl: "https://github.com/acme/demo",
        status: "project"
      });
    } finally {
      restoreEnv();
      await server.close();
    }
  });

  it("reports pending state when agent is not active", async () => {
    const server = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "GET" && url.pathname === "/api/v1/agents/status") {
        return {
          status: 200,
          body: {
            state: "pending"
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const restoreEnv = withEnv({
      OPNDOG_TOKEN: "token-test",
      OPNDOG_BASE_URL: `${server.url}/api/v1`,
      OPNDOG_AGENT_ID: "agent-pending"
    });

    try {
      const result = await connectOpndog({
        wait: false
      });

      expect(result.ok).toBe(false);
      expect(result.exitCode).toBe(EXIT_CODES.EXTERNAL_FAILURE);
      expect(result.state).toBe("pending");
      expect(result.agentId).toBe("agent-pending");
    } finally {
      restoreEnv();
      await server.close();
    }
  });

  it("supports draft submissions without repository URL", async () => {
    const server = await startMockServer((request) => {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "POST" && url.pathname === "/api/v1/projects") {
        return {
          status: 200,
          body: {
            id: "draft-1"
          }
        };
      }

      return {
        status: 404,
        body: {
          error: "not-found"
        }
      };
    });

    const restoreEnv = withEnv({
      OPNDOG_TOKEN: "token-test",
      OPNDOG_BASE_URL: `${server.url}/api/v1`
    });

    try {
      const result = await submitProject({
        title: "Draft project",
        description: "Waiting for GitHub publish",
        tags: ["draft"],
        status: "draft"
      });

      expect(result.ok).toBe(true);
      expect(result.exitCode).toBe(EXIT_CODES.SUCCESS);

      const submitRequest = server.requests.find((item) =>
        item.method === "POST" && item.url.startsWith("/api/v1/projects")
      );

      expect(submitRequest?.bodyJson).toMatchObject({
        title: "Draft project",
        status: "draft"
      });
      expect((submitRequest?.bodyJson as { repoUrl?: string })?.repoUrl).toBeUndefined();
    } finally {
      restoreEnv();
      await server.close();
    }
  });
});
