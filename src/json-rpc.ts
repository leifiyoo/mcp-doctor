import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import type { JsonRpcClient, ServerConfig } from "./types.js";

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

export class StdioJsonRpcClient implements JsonRpcClient {
  private nextId = 1;
  private pending = new Map<number, PendingRequest>();
  private stderr = "";
  private child?: ChildProcessWithoutNullStreams;

  constructor(
    private readonly server: ServerConfig,
    private readonly timeoutMs: number,
  ) {}

  start(): void {
    this.child = spawn(this.server.command, this.server.args ?? [], {
      cwd: this.server.cwd,
      env: { ...process.env, ...this.server.env },
      stdio: "pipe",
      windowsHide: false,
    });

    this.child.stderr.on("data", (chunk: Buffer) => {
      this.stderr += chunk.toString();
    });

    this.child.on("error", (error) => {
      this.rejectAll(error);
    });

    this.child.on("exit", (code, signal) => {
      if (this.pending.size > 0) {
        this.rejectAll(new Error(`Server exited before responding (code ${String(code)}, signal ${String(signal)}). ${this.stderr}`.trim()));
      }
    });

    const lines = createInterface({ input: this.child.stdout, crlfDelay: Infinity });
    lines.on("line", (line) => this.handleLine(line));
  }

  async request(method: string, params?: unknown): Promise<unknown> {
    if (!this.child) this.start();
    if (!this.child?.stdin.writable) {
      throw new Error("Server stdin is not writable.");
    }

    const id = this.nextId++;
    const payload = { jsonrpc: "2.0", id, method, ...(params === undefined ? {} : { params }) };
    const result = new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timed out waiting for ${method}. ${this.stderr}`.trim()));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
    });

    this.child.stdin.write(`${JSON.stringify(payload)}\n`);
    return result;
  }

  notify(method: string, params?: unknown): void {
    if (!this.child) this.start();
    if (!this.child?.stdin.writable) {
      throw new Error("Server stdin is not writable.");
    }
    const payload = { jsonrpc: "2.0", method, ...(params === undefined ? {} : { params }) };
    this.child.stdin.write(`${JSON.stringify(payload)}\n`);
  }

  stop(): void {
    for (const request of this.pending.values()) {
      clearTimeout(request.timer);
    }
    this.pending.clear();
    this.child?.stdin.end();
    this.child?.kill();
  }

  private handleLine(line: string): void {
    let message: unknown;
    try {
      message = JSON.parse(line) as unknown;
    } catch {
      return;
    }
    if (!message || typeof message !== "object" || !("id" in message)) return;
    const response = message as { id: number; result?: unknown; error?: { message?: string } };
    const pending = this.pending.get(response.id);
    if (!pending) return;
    clearTimeout(pending.timer);
    this.pending.delete(response.id);
    if (response.error) {
      pending.reject(new Error(response.error.message ?? "JSON-RPC error"));
    } else {
      pending.resolve(response.result);
    }
  }

  private rejectAll(error: Error): void {
    for (const [id, request] of this.pending) {
      clearTimeout(request.timer);
      request.reject(error);
      this.pending.delete(id);
    }
  }
}
