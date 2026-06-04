import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Issue, ToolDefinition } from "./types.js";

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function toolName(tool: ToolDefinition, index: number): string {
  return typeof tool.name === "string" && tool.name.length > 0 ? tool.name : `tool[${index}]`;
}

export function analyzeTools(tools: ToolDefinition[]): { issues: Issue[] } {
  const issues: Issue[] = [];
  const seen = new Set<string>();

  tools.forEach((tool, index) => {
    const target = toolName(tool, index);
    if (typeof tool.name !== "string" || tool.name.trim().length === 0) {
      issues.push({ code: "tool.name.missing", severity: "high", message: "Tool is missing a name.", target });
    } else {
      if (tool.name.length < 3) {
        issues.push({ code: "tool.name.too_short", severity: "medium", message: "Tool name is too short to be descriptive.", target });
      }
      if (!/^[a-zA-Z][a-zA-Z0-9_.-]*$/.test(tool.name)) {
        issues.push({ code: "tool.name.invalid", severity: "medium", message: "Tool name should be identifier-like.", target });
      }
      if (seen.has(tool.name)) {
        issues.push({ code: "tool.name.duplicate", severity: "high", message: "Tool name is duplicated.", target });
      }
      seen.add(tool.name);
    }

    if (typeof tool.description !== "string" || tool.description.trim().length === 0) {
      issues.push({ code: "tool.description.missing", severity: "medium", message: "Tool is missing a description.", target });
    } else if (tool.description.trim().length < 20) {
      issues.push({ code: "tool.description.too_short", severity: "low", message: "Tool description is too short to explain behavior.", target });
    }

    const schema = asRecord(tool.inputSchema);
    if (!schema) {
      issues.push({ code: "tool.schema.missing", severity: "high", message: "Tool is missing an inputSchema object.", target });
    } else {
      if (schema.type !== "object") {
        issues.push({ code: "tool.schema.type", severity: "medium", message: "Tool inputSchema should be an object schema.", target });
      }
      const properties = asRecord(schema.properties);
      if (!properties || Object.keys(properties).length === 0) {
        issues.push({ code: "tool.schema.properties_missing", severity: "medium", message: "Tool inputSchema has no properties.", target });
      }
    }
  });

  return { issues };
}

export function analyzeSecurity(tools: ToolDefinition[]): { issues: Issue[] } {
  const issues: Issue[] = [];
  const rules = [
    { code: "security.shell_execution", severity: "critical" as const, pattern: /\b(shell|exec|command|bash|powershell|cmd)\b/i, message: "Tool appears able to execute shell commands." },
    { code: "security.file_deletion", severity: "high" as const, pattern: /\b(delete|remove|rm|unlink|wipe)\b/i, message: "Tool appears able to delete files or data." },
    { code: "security.secret_access", severity: "high" as const, pattern: /\b(secret|token|password|credential|api[_-]?key)\b/i, message: "Tool references secrets or credentials." },
    { code: "security.network_access", severity: "medium" as const, pattern: /\b(fetch|http|url|web|download|upload|request)\b/i, message: "Tool appears to access the network." },
  ];

  tools.forEach((tool, index) => {
    const target = toolName(tool, index);
    const haystack = JSON.stringify(tool);
    for (const rule of rules) {
      if (rule.pattern.test(haystack)) {
        issues.push({ code: rule.code, severity: rule.severity, message: rule.message, target });
      }
    }
  });

  return { issues };
}

function readFirstExisting(cwd: string, names: string[]): string | undefined {
  for (const name of names) {
    const path = join(cwd, name);
    if (existsSync(path)) return readFileSync(path, "utf8");
  }
  return undefined;
}

export function analyzeDocumentation(cwd: string): { issues: Issue[] } {
  const issues: Issue[] = [];
  const readme = readFirstExisting(cwd, ["README.md", "readme.md", "README"]);
  if (!readme) {
    issues.push({ code: "docs.readme.missing", severity: "medium", message: "README file was not found.", target: cwd });
  } else {
    if (!/install|installation|setup/i.test(readme)) {
      issues.push({ code: "docs.install.missing", severity: "low", message: "README does not include an installation/setup section.", target: "README" });
    }
    if (!/mcp|model context protocol/i.test(readme)) {
      issues.push({ code: "docs.mcp_context.missing", severity: "low", message: "README does not clearly mention MCP usage.", target: "README" });
    }
    if (!/(claude|cursor|codex|hermes).*({|json)|mcpServers/is.test(readme)) {
      issues.push({ code: "docs.client_config.missing", severity: "low", message: "README does not show an MCP client configuration example.", target: "README" });
    }
  }

  if (!readFirstExisting(cwd, ["LICENSE", "LICENSE.md", "license", "license.md"])) {
    issues.push({ code: "docs.license.missing", severity: "low", message: "License file was not found.", target: cwd });
  }

  return { issues };
}
