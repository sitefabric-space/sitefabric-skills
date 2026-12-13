# Creating New SiteFabric Skills

This guide explains how to author a new skill for `sitefabric-space/sitefabric-skills`.

## 1. Choose a Compliant Name

- Use lowercase kebab-case prefixed with `sitefabric-` (for example `sitefabric-local-seo`).
- Keep `name` under 64 characters and match the directory name under `skills/<name>/` exactly.

## 2. Create the Skill Directory

```text
skills/sitefabric-example/
├── SKILL.md           # Concise entry point with YAML frontmatter
├── references/        # Detailed checklists, rules, and integration guides
├── scripts/           # Optional pure Node.js ESM helpers (zero npm deps)
├── schemas/           # Optional JSON Schemas for structured outputs
├── templates/         # Optional Markdown/JSON output templates
└── examples/          # Optional sanitized fictional examples
```

Do not create empty placeholder folders or files.

## 3. Author `SKILL.md`

Include:

- Valid YAML frontmatter with `name` and `description` (<= 1024 chars, describing **what** the skill does and **when** to activate it).
- Clear activation triggers and supported invocation patterns.
- Execution mode handling (Mode A Standalone, optional Mode B MCP, optional Mode C CLI).
- Input requirements, step-by-step execution workflow, expected outputs, error handling, and validation criteria.
- Relative Markdown links (`./references/...`) so agents load detailed material progressively.

## 4. Keep the Skill Self-Contained

- Never reference `../../docs/` or files outside `skills/<name>/`.
- Use only Node.js built-in modules in `scripts/`.
- Never hardcode credentials, tokens, or project-specific paths.

## 5. Validate, Catalog, and Test

```bash
npm run validate
npm run catalog
npm test
```
