export type Severity = "low" | "medium" | "high" | "critical";
export type Grade = "A" | "B" | "C" | "D" | "F";
export type OutputFormat = "text" | "json" | "markdown";

export interface ServerConfig {
  name: string;
  command: string;
  args?: string[];
  cwd?: string;
  env?: Record<string, string>;
}

export interface DoctorConfig {
  servers: ServerConfig[];
  timeoutMs?: number;
  output?: OutputFormat;
  failBelow?: Grade;
}

export interface ToolDefinition {
  name?: unknown;
  description?: unknown;
  inputSchema?: unknown;
  [key: string]: unknown;
}

export interface Issue {
  code: string;
  severity: Severity;
  message: string;
  target?: string;
}

export interface ScoreResult {
  score: number;
  grade: Grade;
}

export interface ServerScanResult extends ScoreResult {
  name: string;
  command: string;
  args: string[];
  status: "passed" | "warning" | "failed";
  durationMs: number;
  protocol: {
    initialized: boolean;
    toolsListed: boolean;
    serverInfo?: unknown;
    issues: Issue[];
  };
  tools: {
    count: number;
    names: string[];
    issues: Issue[];
  };
  security: {
    issues: Issue[];
  };
  documentation: {
    cwd: string;
    issues: Issue[];
  };
  issues: Issue[];
}

export interface DoctorReport {
  generatedAt: string;
  summary: ScoreResult & {
    servers: number;
    issues: number;
  };
  servers: ServerScanResult[];
}

export interface ScanOptions {
  timeoutMs?: number;
  clientFactory?: (server: ServerConfig, timeoutMs: number) => JsonRpcClient;
}

export interface JsonRpcClient {
  request(method: string, params?: unknown): Promise<unknown>;
  notify?(method: string, params?: unknown): void;
  stop(): void;
}
