# SiteFabric CLI Integration (Mode C — Optional)

The official `sitefabric` CLI (`npm install -g sitefabric`) provides local workspace validation, project scaffolding, route/form syncing, and release publishing.

> **Optional**: The SiteFabric CLI is not required for Mode A (Standalone) execution. Skills check whether `sitefabric` is installed on `PATH` and degrade gracefully when unavailable.

## Documented Public CLI Commands

| Command | Read / Write | Purpose |
| --- | --- | --- |
| `sitefabric --version` | Read | Detect CLI presence and version |
| `sitefabric whoami` | Read | Verify current authenticated SiteFabric account |
| `sitefabric workspace:validate [--dir <path>] [--json]` | Read | Validate local SiteFabric project structure and configuration |
| `sitefabric config path` | Read | Locate local CLI configuration path (never print token contents) |
| `sitefabric create project [name] ...` | Write | Scaffold a new SiteFabric Next.js website |
| `sitefabric <projectId> sync [--dir <path>]` | Write | Sync local routes, `sitemap.local.json`, and forms to SiteFabric CRM |
| `sitefabric <projectId> publish ...` | Write | Build and publish a semantic release |
| `sitefabric app validate [--dir <path>]` | Read | Validate a SiteFabric Marketplace app manifest |

## Audit Guardrails

- During read-only audits, only execute read-only inspection commands (`sitefabric --version`, `sitefabric whoami`, `sitefabric workspace:validate --json`).
- Never run `sync`, `publish`, or `deploy` during an audit.
- Never print or log authentication tokens or config file secrets.
