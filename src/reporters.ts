import type { DoctorReport, Issue } from "./types.js";

function issueLine(issue: Issue): string {
  const target = issue.target ? ` (${issue.target})` : "";
  return `- [${issue.severity}] ${issue.code}${target}: ${issue.message}`;
}

export function renderJsonReport(report: DoctorReport): string {
  return JSON.stringify(report, null, 2);
}

export function renderTextReport(report: DoctorReport): string {
  const lines = [
    "mcp-doctor report",
    `Score: ${report.summary.score} (${report.summary.grade})`,
    `Servers: ${report.summary.servers}`,
    `Issues: ${report.summary.issues}`,
    "",
  ];

  for (const server of report.servers) {
    lines.push(`${server.name}: ${server.status} - ${server.score} (${server.grade})`);
    lines.push(`  initialize: ${server.protocol.initialized ? "ok" : "failed"}`);
    lines.push(`  tools/list: ${server.protocol.toolsListed ? "ok" : "failed"} (${server.tools.count} tools)`);
    const documentationIssues = server.documentation?.issues.length ?? 0;
    lines.push(`  docs: ${documentationIssues === 0 ? "ok" : `${documentationIssues} issue(s)`}`);
    for (const issue of server.issues) {
      lines.push(`  ${issueLine(issue)}`);
    }
  }

  return lines.join("\n");
}

export function renderMarkdownReport(report: DoctorReport): string {
  const lines = [
    "# mcp-doctor report",
    "",
    `**Score:** ${report.summary.score} (${report.summary.grade})`,
    `**Servers:** ${report.summary.servers}`,
    `**Issues:** ${report.summary.issues}`,
    "",
    "| Server | Status | Score | Grade | Tools | Issues |",
    "| --- | --- | ---: | :---: | ---: | ---: |",
  ];

  for (const server of report.servers) {
    lines.push(`| ${server.name} | ${server.status} | ${server.score} | ${server.grade} | ${server.tools.count} | ${server.issues.length} |`);
  }

  for (const server of report.servers) {
    if (server.issues.length === 0) continue;
    lines.push("", `## ${server.name} issues`, "");
    lines.push(...server.issues.map(issueLine));
  }

  return lines.join("\n");
}

export function renderReport(report: DoctorReport, format: "text" | "json" | "markdown"): string {
  if (format === "json") return renderJsonReport(report);
  if (format === "markdown") return renderMarkdownReport(report);
  return renderTextReport(report);
}
