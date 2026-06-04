# mcp-doctor

Diagnose your MCP server before users do.

`mcp-doctor` is a TypeScript CLI that scans Model Context Protocol servers over stdio JSON-RPC. It checks protocol health, tool metadata quality, risky capabilities, and basic repository documentation, then prints a score that is useful locally and in CI.

```bash
npx mcp-doctor scan -- node ./server.mjs
```

Example output:

```text
mcp-doctor report
Score: 92 (A)
Servers: 1
Issues: 1

default: warning - 92 (A)
  initialize: ok
  tools/list: ok (4 tools)
  docs: ok
  - [medium] security.network_access (fetch_url): Tool appears to access the network.
```

## Why

MCP servers are easy to publish but hard to trust quickly. A user or maintainer usually wants to know:

- Does the server start?
- Does `initialize` work?
- Does `tools/list` return valid tools?
- Are tool names, descriptions, and schemas useful?
- Do tools expose risky actions such as shell execution, deleting files, network access, or secret handling?
- Does the repository include basic docs and an MCP client config example?

`mcp-doctor` turns that checklist into one command.

## Installation

For local development:

```bash
npm install
npm run build
```

Use from the repo:

```bash
node dist/src/cli.js scan -- node tests/fixtures/good-server.mjs
```

After publishing to npm, users should be able to run:

```bash
npx mcp-doctor scan -- node ./server.mjs
```

## CLI usage

Scan a command directly:

```bash
mcp-doctor scan -- node ./server.mjs
mcp-doctor scan -- npx -y @modelcontextprotocol/server-filesystem ~/Desktop
mcp-doctor scan -- uvx mcp-server-git --repository .
```

JSON output:

```bash
mcp-doctor scan --json -- node ./server.mjs
```

Markdown output:

```bash
mcp-doctor scan --markdown -- node ./server.mjs
```

Scan from config:

```bash
mcp-doctor --config mcp-doctor.json --fail-below C
```

Named inline server:

```bash
mcp-doctor --server docs="node ./server.mjs" --output text
```

Options:

- `--config <path>`: optional JSON config path. Defaults to `mcp-doctor.json` or `.mcp-doctor.json` when present.
- `--server <name=command>`: scan one named server from the command line. Repeatable.
- `--output <text|json|markdown>`: report format.
- `--json`: shortcut for `--output json`.
- `--markdown`: shortcut for `--output markdown`.
- `--timeout <ms>`: request timeout for `initialize` and `tools/list`.
- `--fail-below <A|B|C|D|F>`: set a non-zero exit code when the summary grade is below the threshold.

## Config file

```json
{
  "timeoutMs": 5000,
  "output": "markdown",
  "failBelow": "C",
  "servers": [
    {
      "name": "docs",
      "command": "node",
      "args": ["./server.mjs"],
      "cwd": ".",
      "env": {
        "NODE_ENV": "production"
      }
    }
  ]
}
```

## MCP client config example

Example Claude Desktop / Cursor-style config for a local server:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["/absolute/path/to/server.mjs"]
    }
  }
}
```

Then scan the same command:

```bash
mcp-doctor scan -- node /absolute/path/to/server.mjs
```

## Checks

`mcp-doctor` sends:

1. `initialize`
2. `notifications/initialized`
3. `tools/list`

Then it analyzes:

- protocol responses
- tool names
- tool descriptions
- `inputSchema` objects
- security-sensitive keywords
- README, license, and client config docs

See [docs/scoring.md](docs/scoring.md), [docs/security-rules.md](docs/security-rules.md), and [docs/examples.md](docs/examples.md).

## GitHub Action

```yaml
name: MCP Doctor

on:
  pull_request:
  push:
    branches: [main]

jobs:
  mcp-doctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: ./action
        with:
          config: mcp-doctor.json
          fail-below: C
```

## Development

```bash
npm test
npm run lint
npm run build
```

## License

MIT
