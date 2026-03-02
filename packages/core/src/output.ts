import { commandEnvelopeSchema, type CommandEnvelope } from "@opndog/schemas";

import type { ExitCode } from "./exit-codes.js";

export function buildEnvelope(params: {
  command: string;
  ok: boolean;
  exitCode: ExitCode;
  data?: unknown;
  errors?: string[];
}): CommandEnvelope {
  return commandEnvelopeSchema.parse({
    command: params.command,
    ok: params.ok,
    exitCode: params.exitCode,
    data: params.data,
    errors: params.errors ?? [],
    timestamp: new Date().toISOString()
  });
}

export function printEnvelope(envelope: CommandEnvelope, json: boolean): void {
  if (json) {
    console.log(JSON.stringify(envelope, null, 2));
    return;
  }

  if (envelope.ok) {
    console.log(`${envelope.command}: success`);
    if (envelope.data) {
      console.log(JSON.stringify(envelope.data, null, 2));
    }
    return;
  }

  console.error(`${envelope.command}: failed (exit code ${envelope.exitCode})`);
  for (const error of envelope.errors) {
    console.error(`- ${error}`);
  }
  if (envelope.data) {
    console.error(JSON.stringify(envelope.data, null, 2));
  }
}
