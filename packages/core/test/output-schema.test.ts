import { describe, expect, it } from "vitest";

import { commandEnvelopeSchema } from "../../schemas/src/index.ts";

import { buildEnvelope } from "../src/output.js";

describe("buildEnvelope", () => {
  it("produces schema-valid command output", () => {
    const envelope = buildEnvelope({
      command: "quality",
      ok: true,
      exitCode: 0,
      data: { checks: [] }
    });

    const parsed = commandEnvelopeSchema.parse(envelope);
    expect(parsed.command).toBe("quality");
  });
});
