import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { loadConfig } from "../src/index.js";

describe("loadConfig", () => {
  test("loads optional JSON config files", async () => {
    const dir = join(process.cwd(), "tests", ".tmp-config");
    await mkdir(dir, { recursive: true });
    const path = join(dir, "mcp-doctor.json");
    await writeFile(path, JSON.stringify({ servers: [{ name: "fixture", command: "node", args: ["server.mjs"] }] }));

    const config = await loadConfig(path);

    expect(config.servers[0]?.name).toBe("fixture");
    expect(config.servers[0]?.command).toBe("node");
  });
});
