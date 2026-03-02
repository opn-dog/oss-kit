import { type GitHubAuthMode } from "./auth.js";
import { type ExitCode } from "./exit-codes.js";
export type PublishAuthMode = GitHubAuthMode;
export type PublishGitHubOptions = {
    owner: string;
    repo: string;
    auth: PublishAuthMode;
    cwd?: string;
    handoff?: boolean;
    handoffReason?: string;
};
export type PublishGitHubResult = {
    ok: boolean;
    exitCode: ExitCode;
    repositoryUrl?: string;
    message: string;
    handoffPath?: string;
};
export declare function publishGithub(options: PublishGitHubOptions): Promise<PublishGitHubResult>;
export declare function writeSubmitHandoff(cwd: string, repositoryUrl: string): Promise<{
    submitScriptPath: string;
}>;
//# sourceMappingURL=publish-github.d.ts.map