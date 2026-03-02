import http from "node:http";
import type { AddressInfo } from "node:net";

export type MockRequest = {
  method: string;
  url: string;
  headers: http.IncomingHttpHeaders;
  bodyText: string;
  bodyJson?: unknown;
};

export type MockResponse = {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
};

export async function startMockServer(
  handler: (request: MockRequest) => Promise<MockResponse | void> | MockResponse | void
): Promise<{
  url: string;
  requests: MockRequest[];
  close: () => Promise<void>;
}> {
  const requests: MockRequest[] = [];

  const server = http.createServer(async (req, res) => {
    const bodyText = await readBody(req);
    const request: MockRequest = {
      method: req.method ?? "GET",
      url: req.url ?? "/",
      headers: req.headers,
      bodyText,
      bodyJson: tryParseJson(bodyText)
    };
    requests.push(request);

    const response = (await handler(request)) ?? { status: 404, body: { error: "Not Found" } };
    const status = response.status ?? 200;
    const headers = response.headers ?? {};

    if (!Object.keys(headers).some((key) => key.toLowerCase() === "content-type")) {
      res.setHeader("content-type", "application/json");
    }

    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }

    res.statusCode = status;

    if (response.body === undefined) {
      res.end();
      return;
    }

    if (typeof response.body === "string") {
      res.end(response.body);
      return;
    }

    res.end(JSON.stringify(response.body));
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${address.port}`,
    requests,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }
  };
}

async function readBody(request: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString("utf8");
}

function tryParseJson(value: string): unknown {
  if (!value.trim()) {
    return undefined;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}
