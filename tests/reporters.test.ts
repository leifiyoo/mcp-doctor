import { describe, expect, test } from "vitest";
import { renderJsonReport, renderMarkdownReport, renderTextReport } from "../src/index.js";

const result = {
  generatedAt: "2026-01-01T00:00:00.000Z",
  summary: { score: 92, grade: "A" as const, servers: 1, issues: 1 },
  servers: [
    {
      name: "fixture",
      command: "node",
      args: ["server.mjs"],
      status: "passed" as const,
      score: 92,
      grade: "A" as const,
      durationMs: 25,
      protocol: { initialized: true, toolsListed: true, serverInfo: { name: "fixture" }, issues: [] },
      tools: { count: 1, names: ["search_docs"], issues: [] },
      security: { issues: [{ code: "security.shell_execution", severity: "critical" as const, message: "shell" }] },
      issues: [{ code: "security.shell_execution", severity: "critical" as const, message: "shell" }],
    },
  ],
};

describe("reporters", () => {
  test("renders text, json, and markdown reports", () => {
    expect(renderTextReport(result)).toContain("mcp-doctor report");
    expect(JSON.parse(renderJsonReport(result)).summary.grade).toBe("A");
    expect(renderMarkdownReport(result)).toContain("| fixture | passed | 92 | A |");
  });
});
