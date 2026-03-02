import { describe, expect, it } from "vitest";

import { EXIT_CODES } from "../src/exit-codes.js";

describe("EXIT_CODES", () => {
  it("matches public contract", () => {
    expect(EXIT_CODES.SUCCESS).toBe(0);
    expect(EXIT_CODES.VALIDATION_ERROR).toBe(2);
    expect(EXIT_CODES.AUTH_ERROR).toBe(3);
    expect(EXIT_CODES.EXTERNAL_FAILURE).toBe(4);
    expect(EXIT_CODES.QUALITY_GATE_FAILURE).toBe(5);
    expect(EXIT_CODES.SECURITY_GATE_FAILURE).toBe(6);
    expect(EXIT_CODES.HUMAN_ACTION_REQUIRED).toBe(7);
  });
});
