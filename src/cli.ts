#!/usr/bin/env node
import { Command } from "commander";
import { pathToFileURL } from "node:url";
import { loadConfig, renderReport, scanServers, compareGrades } from "./index.js";
import type { Grade, OutputFormat, ServerConfig } from "./types.js";

function parseNamedServer(value: string): ServerConfig {
  const [name, ...commandParts] = value.split("=");
  if (!name || commandParts.length === 0) {
    throw new Error("Server must be in name=command arg form.");
  }
  const [command, ...args] = commandParts.join("=").split(/\s+/).filter(Boolean);
  if (!command) {
    throw new Error("Server command is empty.");
  }
  return { name, command, args };
}

function serverFromCommand(parts: string[]): ServerConfig | undefined {
  const [command, ...args] = parts;
  return command ? { name: "default", command, args } : undefined;
}

async function runScan(options: {
  config?: string;
  server?: string[];
  output?: OutputFormat;
  timeout?: number;
  failBelow?: Grade;
  commandParts?: string[];
}): Promise<void> {
  const config = await loadConfig(options.config);
  const cliServers = (options.server ?? []).map(parseNamedServer);
  const positionalServer = serverFromCommand(options.commandParts ?? []);
  const servers = [...config.servers, ...cliServers, ...(positionalServer ? [positionalServer] : [])];
  if (servers.length === 0) {
    throw new Error("No MCP server configured. Use `mcp-doctor scan -- <command> [args]`, --server name=\"command args\", or mcp-doctor.json.");
  }

  const timeoutMs = options.timeout ?? config.timeoutMs;
  const output = options.output ?? config.output ?? "text";
  const report = await scanServers(servers, { timeoutMs });
  process.stdout.write(`${renderReport(report, output)}\n`);

  const failBelow = options.failBelow ?? config.failBelow;
  if (failBelow && compareGrades(report.summary.grade, failBelow) < 0) {
    process.exitCode = 1;
  }
}

function addScanOptions(command: Command): Command {
  return command
    .option("-c, --config <path>", "Path to mcp-doctor JSON config")
    .option("-s, --server <name=command>", "Server command to scan; repeatable", (value, previous: string[]) => [...previous, value], [])
    .option("-o, --output <format>", "Report format: text, json, markdown", "text")
    .option("--json", "Shortcut for --output json")
    .option("--markdown", "Shortcut for --output markdown")
    .option("--timeout <ms>", "JSON-RPC request timeout in milliseconds", (value) => Number.parseInt(value, 10))
    .option("--fail-below <grade>", "Exit non-zero when summary grade is below A, B, C, D, or F");
}

function normalizeOutput(opts: { output?: OutputFormat; json?: boolean; markdown?: boolean }): OutputFormat | undefined {
  if (opts.json) return "json";
  if (opts.markdown) return "markdown";
  return opts.output;
}

export async function runCli(argv = process.argv): Promise<void> {
  const normalizedArgv = argv[2] === "scan" ? [argv[0] ?? "node", argv[1] ?? "mcp-doctor", ...argv.slice(3)] : argv;
  const program = new Command();
  program.name("mcp-doctor").description("Diagnose MCP servers for protocol health, tool quality, and security risks.");

  addScanOptions(program)
    .allowUnknownOption(true)
    .argument("[commandParts...]", "MCP server command after --")
    .action(async (commandParts: string[], opts: { config?: string; server?: string[]; output?: OutputFormat; json?: boolean; markdown?: boolean; timeout?: number; failBelow?: Grade }) => {
      await runScan({ ...opts, output: normalizeOutput(opts), commandParts });
    });

  await program.parseAsync(normalizedArgv);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}