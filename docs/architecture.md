# Architecture

**SiteFabric Skills** is designed as a modular, open-standard AI agent skills repository following the [Agent Skills specification](https://agentskills.io) and compatible with `npx skills` / **skills.sh** discovery.

## Design Goals

1. **Self-Contained Skills**: Every skill directory under `skills/<skill-name>/` contains all instructions, references, registries, schemas, templates, examples, and scripts required to operate independently once installed on a user's machine.
2. **Progressive Disclosure**: Agents read only `name` and `description` from `SKILL.md` frontmatter at startup. Full `SKILL.md` instructions load when activated, and bulky supporting files (`references/`, `registries/`, `schemas/`, `templates/`) are read only when needed.
3. **Zero External Runtime Dependencies**: Skill scripts use standard Node.js 20+ ESM built-ins (`node:fs`, `node:path`, `node:crypto`, `node:url`) so installed skills never require `npm install` inside an agent's skills directory.
4. **Standalone First, Platform Optional**: General-purpose skills run locally against any codebase (Mode A) and optionally enrich results when SiteFabric MCP (Mode B) or SiteFabric CLI (Mode C) is available.
5. **Deterministic Core + Agent Judgment**: Mechanical tasks (file discovery, registry lookup, scoring math, schema validation, report generation, audit diffing) are handled by deterministic scripts; contextual tasks (content nuance, business discovery, prioritization rationale) are guided by structured agent instructions.

## Repository Layout

```text
sitefabric-skills/
├── catalog.json                     # Auto-generated public skills catalog
├── skills/                          # Installable Agent Skills (skills.sh root)
│   ├── sitefabric/                  # /sitefabric orchestrator
│   └── sitefabric-website-audit/    # /sitefabric-website-audit completeness audit
├── docs/                            # Architecture, install, integration & versioning docs
├── scripts/                         # Repo-level validators, catalog generator & tests
├── tests/                           # Fictional business fixtures & integration tests
└── .github/                         # CI workflows, PR template & issue templates
```

## Multi-Website Isolation

SiteFabric manages multiple websites under a single organization. To prevent cross-website edits or mixed audit reports:

- Skills inspect the active directory for `sitefabric.json` (`websiteKey`, `projectId`, `domain`) or `package.json`.
- When MCP is connected, skills confirm `websiteKey` / `websiteId` via `sitefabric_list_websites` before reading website-scoped CMS, SEO, or form data.
- Generated reports are written strictly inside the target website project at `reports/website-completeness/{timestamp}/`.
