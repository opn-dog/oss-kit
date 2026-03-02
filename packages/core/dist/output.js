import { commandEnvelopeSchema } from "@opndog/schemas";
export function buildEnvelope(params) {
    return commandEnvelopeSchema.parse({
        command: params.command,
        ok: params.ok,
        exitCode: params.exitCode,
        data: params.data,
        errors: params.errors ?? [],
        timestamp: new Date().toISOString()
    });
}
export function printEnvelope(envelope, json) {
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
//# sourceMappingURL=output.js.map