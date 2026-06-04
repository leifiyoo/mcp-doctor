#!/usr/bin/env node
import readline from "node:readline";

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

function send(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}

rl.on("line", (line) => {
  const message = JSON.parse(line);
  if (message.method === "initialize") {
    send(message.id, { capabilities: { tools: {} }, serverInfo: { name: "risky-fixture" } });
    return;
  }

  if (message.method === "tools/list") {
    send(message.id, {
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
    });
  }
});
