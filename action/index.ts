import { compareGrades, loadConfig, renderMarkdownReport, scanServers } from "../src/index.js";
import { pathToFileURL } from "node:url";
import type { Grade } from "../src/types.js";

function input(name: string, fallback = ""): string {
  return process.env[`INPUT_${name.toUpperCase().replaceAll("-", "_")}`] ?? fallback;
}

export async function runAction(): Promise<void> {
  const configPath = input("config", "mcp-doctor.json");
  const failBelow = input("fail-below", "") as Grade | "";
  const config = await loadConfig(configPath);
  const report = await scanServers(config.servers, { timeoutMs: config.timeoutMs });
  process.stdout.write(`${renderMarkdownReport(report)}\n`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFile } = await import("node:fs/promises");
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${renderMarkdownReport(report)}\n`);
  }

  if (failBelow && compareGrades(report.summary.grade, failBelow) < 0) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runAction().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
