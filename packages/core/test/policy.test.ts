import { describe, expect, it } from "vitest";

import { evaluateSecurityPolicy } from "../src/policy.js";

describe("evaluateSecurityPolicy", () => {
  it("fails when critical vulnerability exists", () => {
    const decision = evaluateSecurityPolicy(
      [
        {
          id: "1",
          source: "scanner",
          severity: "critical",
          title: "critical",
          runtimeDependency: true,
          acceptedRisk: false
        }
      ],
      "baseline"
    );

    expect(decision.passed).toBe(false);
    expect(decision.reason).toContain("Critical");
  });

  it("fails on medium without acceptance", () => {
    const decision = evaluateSecurityPolicy(
      [
        {
          id: "2",
          source: "scanner",
          severity: "medium",
          title: "medium",
          runtimeDependency: false,
          acceptedRisk: false
        }
      ],
      "baseline"
    );

    expect(decision.passed).toBe(false);
    expect(decision.mediumUnacceptedCount).toBe(1);
  });

  it("passes medium with acceptance", () => {
    const decision = evaluateSecurityPolicy(
      [
        {
          id: "3",
          source: "scanner",
          severity: "medium",
          title: "medium",
          runtimeDependency: false,
          acceptedRisk: true
        }
      ],
      "baseline"
    );

    expect(decision.passed).toBe(true);
  });
});
