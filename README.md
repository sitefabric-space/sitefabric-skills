# SiteFabric Skills

**Multiple Sites. One Fabric.**

Official public collection of reusable AI agent skills for [SiteFabric](https://sitefabric.space) — covering intelligent website completeness auditing, multi-site orchestration, content quality analysis, SEO readiness, and digital operations automation.

Built on the open [Agent Skills specification](https://agentskills.io) and compatible with **skills.sh**, **Google Antigravity**, **Claude Code**, **OpenAI Codex**, **Cursor**, **Gemini CLI**, and any Agent Skills-compatible environment.

---

## Features

- **Zero-Auth Public Installation**: Install directly with `npx skills add sitefabric-space/sitefabric-skills` — no GitHub authentication or SiteFabric account required.
- **Standalone First, Platform Ready**: General-purpose skills run locally against any website codebase (Mode A) and automatically unlock optional **SiteFabric MCP** (Mode B) and **SiteFabric CLI** (Mode C) capabilities when configured.
- **40+ Business Categories Built In**: Dynamic website completeness auditing tailored to 40 distinct industries (home services, e-commerce, SaaS, healthcare, logistics, legal, hospitality, and more) plus dynamic analysis for emerging or hybrid models.
- **Deterministic 100-Point Scoring**: Transparent category weights, separate verification coverage reporting, independent critical issue detection, and 14 machine-readable + Markdown report artifacts.
- **Self-Contained & Dependency-Free**: Every skill in `skills/<name>/` works independently outside this repository with zero external runtime npm dependencies.
- **Read-Only & Safe by Default**: Audits never modify website code, submit live forms, or publish changes automatically, and treat all inspected website text as untrusted data.

---

## Architecture

```mermaid
flowchart TB
    User["User / AI Agent\n(Antigravity, Claude Code, Codex, Cursor, Gemini CLI)"] --> Orch["/sitefabric\nOrchestrator Skill"]
    Orch --> Modes["Execution Mode Detection"]
    Modes --> ModeA["Mode A: Standalone\nLocal files, Next.js routes,\nsitefabric.json, sitemap.xml"]
    Modes --> ModeB["Mode B: MCP Connected (Optional)\nSiteFabric Remote MCP Server\nhttps://mcp.sitefabric.space"]
    Modes --> ModeC["Mode C: CLI Connected (Optional)\nsitefabric CLI"]
    Orch --> Audit["/sitefabric-website-audit\nWebsite Completeness Audit"]
    Audit --> Registry["40+ Business Categories\nRegistry + Dynamic Analysis"]
    Audit --> Engine["Deterministic Scoring Engine\n+ 14-Artifact Report Generator"]
    Engine --> Reports["reports/website-completeness/{timestamp}/\nMarkdown + JSON Schemas"]
```

For full architectural details, see [docs/architecture.md](./docs/architecture.md).

---

## Supported AI Agents

| Agent / Environment | Support | Global / Project Install |
| --- | --- | --- |
| **Google Antigravity** | Native (`SKILL.md`) | `npx skills add ... -a antigravity -g -y` |
| **Claude Code** | Native (`SKILL.md`) | `npx skills add ... -a claude-code` |
| **OpenAI Codex** | Native (`SKILL.md`) | `npx skills add ... -a codex` |
| **Cursor** | Native (`SKILL.md`) | `npx skills add ... -a cursor` |
| **Gemini CLI** | Native (`SKILL.md`) | `npx skills add ... -a gemini-cli` |
| **Other Agent Skills clients** | Open Standard (`agentskills.io` / `skills.sh`) | `npx skills add sitefabric-space/sitefabric-skills` |

---

## Prerequisites

- **Node.js 20+** (for `npx skills` and standalone Node.js ESM audit scripts).
- **Optional**: A [SiteFabric](https://sitefabric.space) account + [sitefabric-mcp](https://github.com/sitefabric-space/sitefabric-mcp) or `sitefabric` CLI only if you want Mode B (MCP) or Mode C (CLI) CMS/CRM enrichment.

---

## Installation

### One-Command Installation (All Skills)

```bash
npx skills add sitefabric-space/sitefabric-skills
```

### Install an Individual Skill

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill sitefabric-website-audit
```

### Global Installation for Google Antigravity

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill '*' -a antigravity -g -y
```

### List Available Skills Before Installing

```bash
npx skills add sitefabric-space/sitefabric-skills --list
```

See [docs/installation.md](./docs/installation.md) for per-agent options, project-scoped installs, and `skills.sh` discovery details.

---

## Available Skills

The machine-readable catalog is published in [catalog.json](./catalog.json).

| Skill | Invocation | Description | Modes |
| --- | --- | --- | --- |
| **[`sitefabric`](./skills/sitefabric/SKILL.md)** | `/sitefabric` | Main entry point and orchestrator for SiteFabric operations. Discovers installed skills, detects active website context and execution modes (Standalone, MCP, CLI), prevents cross-project edits, and routes requests. | A, B, C |
| **[`sitefabric-website-audit`](./skills/sitefabric-website-audit/SKILL.md)** | `/sitefabric-website-audit` | Comprehensive website completeness audit across 40+ business categories. Evaluates page coverage, section depth, content quality, SEO, local SEO, conversion readiness, trust policies, deterministic scoring, and 14-file report generation. | A, B, C |

Planned skills are documented in [ROADMAP.md](./ROADMAP.md).

---

## Usage Examples

### Orchestrator (`/sitefabric`)

```text
/sitefabric audit my website
/sitefabric check missing pages
/sitefabric review website content
/sitefabric identify SEO issues
/sitefabric analyze this project
```

### Website Completeness Audit (`/sitefabric-website-audit`)

```text
/sitefabric-website-audit
/sitefabric-website-audit quick
/sitefabric-website-audit full
/sitefabric-website-audit pages
/sitefabric-website-audit content
/sitefabric-website-audit seo
/sitefabric-website-audit competitors
/sitefabric-website-audit conversion
/sitefabric-website-audit compare
/sitefabric-website-audit plan
/sitefabric-website-audit https://example.com
```

### Running the Standalone Audit Script Directly

Every installed copy of `sitefabric-website-audit` includes self-contained Node.js scripts that can run directly against any local website project:

```bash
node skills/sitefabric-website-audit/scripts/run-audit.mjs \
  --project /path/to/your-website \
  --mode full
```

Reports are saved inside the target website project under `reports/website-completeness/{timestamp}/`.

---

## Execution Modes

| Mode | Name | When Used | Requirements |
| --- | --- | --- | --- |
| **Mode A** | **Standalone** | Default for local projects and public URLs. Reads source routes, `sitefabric.json`, `sitemap.xml`, and content directly. | None (Node.js 20+ for scripts) |
| **Mode B** | **MCP Connected** | Optional enrichment via the 14 documented tools on `https://mcp.sitefabric.space` (pages, SEO metadata, SEO audits, forms, deployments). | [sitefabric-mcp](https://github.com/sitefabric-space/sitefabric-mcp) + `SITEFABRIC_TOKEN` |
| **Mode C** | **CLI Connected** | Optional workspace validation and sync/publish status via the `sitefabric` CLI. | `sitefabric` CLI (`npm i -g sitefabric`) |

See [docs/execution-modes.md](./docs/execution-modes.md), [docs/mcp-integration.md](./docs/mcp-integration.md), and [docs/cli-integration.md](./docs/cli-integration.md).

---

## Updating & Removing Skills

### Update Installed Skills

```bash
npx skills update
```

Or re-run `npx skills add sitefabric-space/sitefabric-skills --skill '*' -a antigravity -g -y` to refresh all skills.

### Remove a Skill

```bash
npx skills remove sitefabric-website-audit
```

---

## Troubleshooting

- **Skill not discovered after install**: Confirm you passed the matching `-a <agent>` flag (for example `-a antigravity -g`) or installed into your project's `.agents/skills/` directory.
- **`sitefabric` MCP tools unavailable**: MCP is optional. Skills automatically fall back to Mode A (Standalone). To enable Mode B, install [sitefabric-space/sitefabric-mcp](https://github.com/sitefabric-space/sitefabric-mcp) and set `SITEFABRIC_TOKEN`.
- **Node version errors**: Skill helper scripts require Node.js `>= 20.0.0` (`node -v`).
- **Audit reports missing remote pages**: In Mode A without live crawling, only local routes and `sitemap.xml` are verified; remote-only checks are marked `UNVERIFIED` rather than guessed.

---

## Contributing, Security & Versioning

- **Contributing**: See [CONTRIBUTING.md](./CONTRIBUTING.md) and [docs/creating-skills.md](./docs/creating-skills.md).
- **Security**: See [SECURITY.md](./SECURITY.md) to report vulnerabilities privately.
- **Versioning**: See [docs/versioning.md](./docs/versioning.md) and [CHANGELOG.md](./CHANGELOG.md).
- **Roadmap**: See [ROADMAP.md](./ROADMAP.md) for upcoming `sitefabric-*` skills.
- **Related Repository**: [sitefabric-space/sitefabric-mcp](https://github.com/sitefabric-space/sitefabric-mcp) — Official SiteFabric MCP Server & Agent Plugin.

---

## License

Licensed under the [MIT License](./LICENSE).
