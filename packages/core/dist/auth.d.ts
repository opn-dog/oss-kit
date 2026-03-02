export type GitHubAuthMode = "auto" | "token" | "gh" | "device";
export type GitHubAuthState = {
    requestedMode: GitHubAuthMode;
    resolvedMode: "token" | "gh" | "device" | "none";
    tokenAvailable: boolean;
    ghAvailable: boolean;
    ghAuthenticated: boolean;
    ready: boolean;
    message: string;
    remediation: string[];
};
export declare function detectGitHubAuthState(requestedMode: GitHubAuthMode, cwd?: string, env?: NodeJS.ProcessEnv): Promise<GitHubAuthState>;
export declare function isCommandAvailable(command: string, args?: string[], cwd?: string): Promise<boolean>;
//# sourceMappingURL=auth.d.ts.map