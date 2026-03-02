import { describe, expect, it } from "vitest";

import { isValidGithubRepoUrl } from "../src/submit.js";

describe("isValidGithubRepoUrl", () => {
  it("accepts standard GitHub URL", () => {
    expect(isValidGithubRepoUrl("https://github.com/acme/project")).toBe(true);
  });

  it("rejects invalid URL", () => {
    expect(isValidGithubRepoUrl("https://example.com/acme/project")).toBe(false);
  });
});
