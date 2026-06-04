import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import type { DoctorConfig } from "./types.js";

const serverConfigSchema = z.object({
  name: z.string().min(1),
  command: z.string().min(1),
  args: z.array(z.string()).optional(),
  cwd: z.string().optional(),
  env: z.record(z.string(), z.string()).optional(),
});

const doctorConfigSchema = z.object({
  servers: z.array(serverConfigSchema).min(1),
  timeoutMs: z.number().int().positive().optional(),
  output: z.enum(["text", "json", "markdown"]).optional(),
  failBelow: z.enum(["A", "B", "C", "D", "F"]).optional(),
});

export async function loadConfig(path?: string): Promise<DoctorConfig> {
  const candidates = path ? [path] : ["mcp-doctor.json", ".mcp-doctor.json"];
  const found = candidates.map((candidate) => resolve(candidate)).find((candidate) => existsSync(candidate));
  if (!found) {
    return { servers: [] };
  }

  const raw = await readFile(found, "utf8");
  const parsed = JSON.parse(raw) as unknown;
  return doctorConfigSchema.parse(parsed);
}
