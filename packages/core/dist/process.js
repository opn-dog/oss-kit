import { spawn } from "node:child_process";
export function execCmd(cmd, args, cwd = process.cwd()) {
    return new Promise((resolve, reject) => {
        const child = spawn(cmd, args, {
            cwd,
            shell: false,
            env: process.env
        });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", (chunk) => {
            stdout += chunk.toString();
        });
        child.stderr.on("data", (chunk) => {
            stderr += chunk.toString();
        });
        child.on("error", (error) => {
            reject(error);
        });
        child.on("close", (code) => {
            resolve({
                code: code ?? 1,
                stdout,
                stderr
            });
        });
    });
}
//# sourceMappingURL=process.js.map