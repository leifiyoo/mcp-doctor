# Security Rules

Security checks are heuristics over tool names, descriptions, and schemas. They do not prove exploitability; they identify tools that deserve human review.

| Code | Severity | Heuristic |
| --- | --- | --- |
| `security.shell_execution` | critical | Tool metadata mentions shell, exec, command, bash, PowerShell, or cmd. |
| `security.file_deletion` | high | Tool metadata mentions delete, remove, rm, unlink, or wipe. |
| `security.secret_access` | high | Tool metadata mentions secrets, tokens, passwords, credentials, or API keys. |
| `security.network_access` | medium | Tool metadata mentions fetch, HTTP, URLs, web access, download, upload, or requests. |

Recommended review questions:

- Does the tool require explicit user approval for destructive or external actions?
- Are paths constrained to intended workspaces?
- Are secrets redacted from logs and responses?
- Are network destinations allowlisted when appropriate?
