import path from "node:path";
import { opndogProjectManifestSchema } from "@opndog/schemas";
import { readJson, writeJson } from "./io.js";
export async function loadManifest(cwd = process.cwd()) {
    const manifestPath = path.join(cwd, "opndog.json");
    const raw = await readJson(manifestPath);
    if (!raw) {
        return null;
    }
    return opndogProjectManifestSchema.parse(raw);
}
export async function saveManifest(manifest, cwd = process.cwd()) {
    const manifestPath = path.join(cwd, "opndog.json");
    const parsed = opndogProjectManifestSchema.parse(manifest);
    await writeJson(manifestPath, parsed);
}
//# sourceMappingURL=manifest.js.map