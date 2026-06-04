import { analyzeDocumentation, analyzeSecurity, analyzeTools } from "./checks.js";
import { StdioJsonRpcClient } from "./json-rpc.js";
import { gradeForScore, scoreScan } from "./scoring.js";
import type { DoctorReport, Issue, ScanOptions, ServerConfig, ServerScanResult, ToolDefinition } from "./types.js";

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function extractTools(result: unknown): ToolDefinition[] {
  const record = asRecord(result);
  return Array.isArray(record?.tools) ? (record.tools as ToolDefinition[]) : [];
}

export async function scanServer(server: ServerConfig, options: ScanOptions = {}): Promise<ServerScanResult> {
  const started = Date.now();
  const timeoutMs = options.timeoutMs ?? 5000;
  const protocolIssues: Issue[] = [];
  let initialized = false;
  let toolsListed = false;
  let serverInfo: unknown;
  let tools: ToolDefinition[] = [];
  const client = options.clientFactory?.(server, timeoutMs) ?? new StdioJsonRpcClient(server, timeoutMs);

  try {
    const initialize = asRecord(await client.request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "mcp-doctor", version: "0.1.0" },
    }));
    initialized = true;
    serverInfo = initialize?.serverInfo;
    if (!asRecord(initialize?.capabilities)) {
      protocolIssues.push({ code: "protocol.capabilities.missing", severity: "high", message: "initialize response is missing capabilities." });
    }

    client.notify?.("notifications/initialized");

    const list = await client.request("tools/list", {});
    toolsListed = true;
    tools = extractTools(list);
    if (!Array.isArray(asRecord(list)?.tools)) {
      protocolIssues.push({ code: "protocol.tools_list.invalid", severity: "high", message: "tools/list response is missing a tools array." });
    }
  } catch (error) {
    protocolIssues.push({
      code: initialized ? "protocol.tools_list.failed" : "protocol.initialize.failed",
      severity: "critical",
      message: error instanceof Error ? error.message : String(error),
    });
  } finally {
    client.stop();
  }

  const toolChecks = analyzeTools(tools);
  const securityChecks = analyzeSecurity(tools);
  const documentationChecks = analyzeDocumentation(server.cwd ?? process.cwd());
  const scored = scoreScan({ protocolIssues, toolIssues: toolChecks.issues, securityIssues: securityChecks.issues, documentationIssues: documentationChecks.issues });
  const issues = [...protocolIssues, ...toolChecks.issues, ...securityChecks.issues, ...documentationChecks.issues];
  const status = protocolIssues.some((issue) => issue.severity === "critical") ? "failed" : issues.length > 0 ? "warning" : "passed";

  return {
    name: server.name,
    command: server.command,
    args: server.args ?? [],
    status,
    score: scored.score,
    grade: scored.grade,
    durationMs: Date.now() - started,
    protocol: { initialized, toolsListed, serverInfo, issues: protocolIssues },
    tools: { count: tools.length, names: tools.map((tool, index) => (typeof tool.name === "string" ? tool.name : `tool[${index}]`)), issues: toolChecks.issues },
    security: { issues: securityChecks.issues },
    documentation: { cwd: server.cwd ?? process.cwd(), issues: documentationChecks.issues },
    issues,
  };
}

export async function scanServers(servers: ServerConfig[], options: ScanOptions = {}): Promise<DoctorReport> {
  const results = [];
  for (const server of servers) {
    results.push(await scanServer(server, options));
  }
  const average = results.length === 0 ? 0 : Math.round(results.reduce((sum, result) => sum + result.score, 0) / results.length);
  return {
    generatedAt: new Date().toISOString(),
    summary: {
      score: average,
      grade: gradeForScore(average),
      servers: results.length,
      issues: results.reduce((sum, result) => sum + result.issues.length, 0),
    },
    servers: results,
  };
}
