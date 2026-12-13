# Skill Conventions

All skills in `sitefabric-space/sitefabric-skills` are validated automatically by `scripts/validate-skills.mjs` and `scripts/validate-schemas.mjs`.

## Naming Rules

- Directory path: `skills/<skill-name>/`
- Allowed names: `sitefabric` (root orchestrator) or `sitefabric-<lowercase-kebab-case>`.
- `name` in `SKILL.md` frontmatter must match the directory name exactly, contain only `a-z`, `0-9`, and `-`, never start or end with `-`, and be at most 64 characters.

## Frontmatter Rules

```yaml
---
name: sitefabric-website-audit
description: Concise summary of what the skill does and when an agent should activate it (<= 1024 characters).
---
```

- Both `name` and `description` are mandatory.
- `description` must be non-empty and `<= 1024` characters.

## Required `SKILL.md` Sections

Every `SKILL.md` should clearly cover:

1. Activation / When to Use
2. Execution Modes (Standalone, optional MCP, optional CLI)
3. Inputs
4. Workflow / Execution Instructions
5. Outputs
6. Error Handling & Safety Guardrails
7. Validation Criteria

## Progressive Disclosure & Self-Containment

- Keep `SKILL.md` concise so activation does not bloat the context window.
- Link supporting docs with relative paths (`./references/...`, `./scripts/...`).
- Every relative link inside `skills/<name>/SKILL.md` must resolve to an existing file inside `skills/<name>/`.

## Public Distribution Hygiene

- Use fictional businesses and RFC 2606 domains (`example.com`, `example.com.au`) in all examples and fixtures.
- Never include tokens, credentials, `.env` files, internal hostnames, or customer data.
