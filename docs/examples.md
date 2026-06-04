# Examples

## Scan a local server

```bash
npx mcp-doctor --server docs="node ./server.mjs"
```

## Emit JSON for automation

```bash
npx mcp-doctor --config mcp-doctor.json --output json > mcp-doctor-report.json
```

## Markdown report in CI

```bash
npx mcp-doctor --config mcp-doctor.json --output markdown --fail-below C
```

## Multiple servers

```json
{
  "servers": [
    { "name": "docs", "command": "node", "args": ["./docs-server.mjs"] },
    { "name": "repo", "command": "python", "args": ["./repo_server.py"] }
  ]
}
```

## Fixture server shape

An MCP server should accept newline-delimited JSON-RPC on stdin and write responses on stdout:

```json
{ "jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {} }
```

The `tools/list` result should contain a `tools` array with names, descriptions, and JSON Schema input schemas.
