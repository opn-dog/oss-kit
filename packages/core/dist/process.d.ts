export type ExecResult = {
    code: number;
    stdout: string;
    stderr: string;
};
export declare function execCmd(cmd: string, args: string[], cwd?: string): Promise<ExecResult>;
//# sourceMappingURL=process.d.ts.map