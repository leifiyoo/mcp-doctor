import { describe, expect, test } from "vitest";
import { analyzeSecurity, analyzeTools, scoreScan } from "../src/index.js";

describe("tool and security checks", () => {
  test("flags weak tool metadata and risky capabilities", () => {
    const tools = [
      { name: "x", description: "", inputSchema: { type: "object" } },
      {
        name: "shell_exec",
        description: "Run shell commands and delete files.",
        inputSchema: { type: "object", properties: { command: { type: "string" } } },
      },
    ];

    expect(analyzeTools(tools).issues.map((issue) => issue.code)).toContain("tool.name.too_short");
    expect(analyzeSecurity(tools).issues.map((issue) => issue.code)).toContain("security.shell_execution");
  });

  test("scores healthy scans as A and risky scans below that", () => {
    const healthy = scoreScan({ protocolIssues: [], toolIssues: [], securityIssues: [] });
    const risky = scoreScan({
      protocolIssues: [],
      toolIssues: [{ code: "tool.description.missing", severity: "medium", message: "missing" }],
      securityIssues: [{ code: "security.shell_execution", severity: "critical", message: "shell" }],
    });

    expect(healthy.grade).toBe("A");
    expect(risky.score).toBeLessThan(healthy.score);
    expect(risky.grade).not.toBe("A");
  });
});
