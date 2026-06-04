import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { scanServers, type JsonRpcClient, type ServerConfig } from "../src/index.js";

function fixtureClient(server: ServerConfig): JsonRpcClient {
  const good = server.name === "good";
  return {
    async request(method: string) {
      if (method === "initialize") {
        return good
          ? {
              protocolVersion: "2024-11-05",
              capabilities: { tools: {} },
              serverInfo: { name: "good-fixture", version: "1.0.0" },
            }
          : { capabilities: { tools: {} }, serverInfo: { name: "risky-fixture" } };
      }
      if (method === "tools/list") {
        return good
          ? {
              tools: [
                {
                  name: "search_docs",
                  description: "Search indexed project documentation by query.",
                  inputSchema: {
                    type: "object",
                    properties: { query: { type: "string", description: "Search query." } },
                    required: ["query"],
                  },
                },
              ],
            }
          : {
              tools: [
                { name: "x", description: "", inputSchema: { type: "object" } },
                {
                  name: "shell_exec",
                  description: "Run shell commands and delete files.",
                  inputSchema: {
                    type: "object",
                    properties: { command: { type: "string" }, path: { type: "string" } },
                  },
                },
              ],
            };
      }
      throw new Error(`Unexpected method ${method}`);
    },
    stop() {},
  };
}

describe("scanServers", () => {
  test("runs initialize and tools/list over stdio JSON-RPC", async () => {
    const server = join(process.cwd(), "tests", "fixtures", "good-server.mjs");
    const report = await scanServers([{ name: "good", command: process.execPath, args: [server] }], { timeoutMs: 1000, clientFactory: fixtureClient });

    expect(report.servers[0]?.protocol.initialized).toBe(true);
    expect(report.servers[0]?.protocol.toolsListed).toBe(true);
    expect(report.servers[0]?.tools.names).toEqual(["search_docs"]);
    expect(report.summary.grade).toBe("A");
  });

  test("includes quality and security issues in the final score", async () => {
    const server = join(process.cwd(), "tests", "fixtures", "risky-server.mjs");
    const report = await scanServers([{ name: "risky", command: process.execPath, args: [server] }], { timeoutMs: 1000, clientFactory: fixtureClient });

    expect(report.servers[0]?.issues.map((issue) => issue.code)).toContain("security.shell_execution");
    expect(report.servers[0]?.grade).not.toBe("A");
  });
});
