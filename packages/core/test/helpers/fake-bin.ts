import fs from "node:fs/promises";
import path from "node:path";

export async function createFakeBinary(
  binDir: string,
  name: string,
  content: string
): Promise<string> {
  await fs.mkdir(binDir, { recursive: true });
  const binPath = path.join(binDir, name);
  await fs.writeFile(binPath, content, "utf8");
  await fs.chmod(binPath, 0o755);
  return binPath;
}

export function withPrependedPath(binDir: string): () => void {
  const originalPath = process.env.PATH ?? "";
  process.env.PATH = `${binDir}:${originalPath}`;
  return () => {
    process.env.PATH = originalPath;
  };
}

export function withEnv(overrides: Record<string, string | undefined>): () => void {
  const previous = new Map<string, string | undefined>();

  for (const [key, value] of Object.entries(overrides)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  return () => {
    for (const [key, value] of previous.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  };
}
