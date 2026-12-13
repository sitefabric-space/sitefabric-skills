# Installation Guide

**SiteFabric Skills** is a public repository and requires **no GitHub authentication** and **no SiteFabric account** to install or use standalone skills.

## Prerequisites

- **Node.js 20+** (`node -v`)
- `npx` (bundled with npm)

## Install All Skills

```bash
npx skills add sitefabric-space/sitefabric-skills
```

## List Available Skills First

```bash
npx skills add sitefabric-space/sitefabric-skills --list
```

## Install an Individual Skill

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill sitefabric-website-audit
```

Or install only the orchestrator:

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill sitefabric
```

## Agent-Specific Global Installation

### Google Antigravity

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill '*' -a antigravity -g -y
```

### Claude Code

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill '*' -a claude-code -g -y
```

### OpenAI Codex

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill '*' -a codex -g -y
```

### Cursor

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill '*' -a cursor -g -y
```

### Gemini CLI

```bash
npx skills add sitefabric-space/sitefabric-skills \
  --skill '*' -a gemini-cli -g -y
```

## Project-Scoped Installation

Omit `-g` inside a website repository to install skills locally to that project (for example under `.agents/skills/`):

```bash
npx skills add sitefabric-space/sitefabric-skills --skill '*' -y
```

## Updating & Removing Skills

```bash
# Update all installed skills
npx skills update

# Remove a specific skill
npx skills remove sitefabric-website-audit
```

## Optional: Connecting SiteFabric MCP or CLI

To unlock Mode B (CMS/SEO/Forms MCP enrichment) or Mode C (CLI workspace validation):

- **SiteFabric MCP**: Follow [sitefabric-space/sitefabric-mcp](https://github.com/sitefabric-space/sitefabric-mcp).
- **SiteFabric CLI**: Run `npm install -g sitefabric` and authenticate with `sitefabric login`.

Both integrations are optional; `sitefabric-website-audit` works completely standalone without them.
