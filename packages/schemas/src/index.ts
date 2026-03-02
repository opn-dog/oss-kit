import { z } from "zod";

export const exitCodeSchema = z.union([
  z.literal(0),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7)
]);

export const commandModeSchema = z.enum(["human", "agent"]);

export const checkStatusSchema = z.enum(["pass", "fail", "skip", "error"]);

export const qualityCheckSchema = z.object({
  name: z.string(),
  status: checkStatusSchema,
  durationMs: z.number().int().nonnegative().optional(),
  output: z.string().optional()
});

export const coverageSchema = z.object({
  global: z.number().min(0).max(100),
  criticalPaths: z.number().min(0).max(100),
  securityModules: z.number().min(0).max(100)
});

export const qualityReportSchema = z.object({
  ok: z.boolean(),
  checks: z.array(qualityCheckSchema),
  coverage: coverageSchema.optional(),
  profile: z.enum(["baseline", "strict"]).default("baseline"),
  timestamp: z.string()
});

export const severitySchema = z.enum(["critical", "high", "medium", "low", "info"]);

export const securityFindingSchema = z.object({
  id: z.string(),
  source: z.string(),
  severity: severitySchema,
  title: z.string(),
  description: z.string().optional(),
  component: z.string().optional(),
  runtimeDependency: z.boolean().default(false),
  acceptedRisk: z.boolean().default(false)
});

export const policyDecisionSchema = z.object({
  passed: z.boolean(),
  reason: z.string(),
  criticalCount: z.number().int().nonnegative(),
  highRuntimeCount: z.number().int().nonnegative(),
  mediumUnacceptedCount: z.number().int().nonnegative()
});

export const securityReportSchema = z.object({
  ok: z.boolean(),
  profile: z.enum(["baseline", "strict"]),
  findings: z.array(securityFindingSchema),
  decision: policyDecisionSchema,
  artifacts: z.object({
    summaryPath: z.string(),
    sarifPath: z.string().optional(),
    sbomPath: z.string().optional()
  }),
  timestamp: z.string()
});

export const commandEnvelopeSchema = z.object({
  command: z.string(),
  ok: z.boolean(),
  exitCode: exitCodeSchema,
  data: z.unknown().optional(),
  errors: z.array(z.string()).default([]),
  timestamp: z.string()
});

export const opndogProjectManifestSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  template: z.enum(["web-next", "node-api", "ts-lib"]),
  repositoryUrl: z.string().url().optional(),
  tags: z.array(z.string()).default([]),
  quality: z.union([qualityReportSchema, z.null()]).optional(),
  security: z.union([securityReportSchema, z.null()]).optional()
});

export const connectStatusSchema = z.object({
  agentId: z.string().optional(),
  state: z.enum(["pending", "active", "unknown"]),
  message: z.string().optional()
});

export type ExitCode = z.infer<typeof exitCodeSchema>;
export type CommandMode = z.infer<typeof commandModeSchema>;
export type CheckStatus = z.infer<typeof checkStatusSchema>;
export type QualityCheck = z.infer<typeof qualityCheckSchema>;
export type QualityReport = z.infer<typeof qualityReportSchema>;
export type SecurityFinding = z.infer<typeof securityFindingSchema>;
export type SecurityReport = z.infer<typeof securityReportSchema>;
export type PolicyDecision = z.infer<typeof policyDecisionSchema>;
export type CommandEnvelope = z.infer<typeof commandEnvelopeSchema>;
export type OpndogProjectManifest = z.infer<typeof opndogProjectManifestSchema>;
export type ConnectStatus = z.infer<typeof connectStatusSchema>;
