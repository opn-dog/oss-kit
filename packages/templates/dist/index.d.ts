export type TemplateName = "web-next" | "node-api" | "ts-lib";
export type TemplateMode = "human" | "agent";
export type ScaffoldTemplateOptions = {
    projectName: string;
    template: TemplateName;
    packageManager: "pnpm" | "npm";
    license: string;
    mode: TemplateMode;
};
export declare function scaffoldTemplate(targetDir: string, options: ScaffoldTemplateOptions): Promise<string[]>;
//# sourceMappingURL=index.d.ts.map