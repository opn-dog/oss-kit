import path from "node:path";

import { opndogProjectManifestSchema, type OpndogProjectManifest } from "@opndog/schemas";

import { readJson, writeJson } from "./io.js";

export async function loadManifest(cwd = process.cwd()): Promise<OpndogProjectManifest | null> {
  const manifestPath = path.join(cwd, "opndog.json");
  const raw = await readJson<unknown>(manifestPath);
  if (!raw) {
    return null;
  }
  return opndogProjectManifestSchema.parse(raw);
}

export async function saveManifest(
  manifest: OpndogProjectManifest,
  cwd = process.cwd()
): Promise<void> {
  const manifestPath = path.join(cwd, "opndog.json");
  const parsed = opndogProjectManifestSchema.parse(manifest);
  await writeJson(manifestPath, parsed);
}
