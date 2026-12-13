# Contributing to SiteFabric Skills

Thank you for your interest in contributing to the official **SiteFabric AI Agent Skills** collection!

## Ways to Contribute

- Report bugs or inaccuracies in existing skills, registries, or scoring rules.
- Suggest new business categories or improvements to existing category requirements in `skills/sitefabric-website-audit/registries/business-categories.json`.
- Propose or contribute new skills aligned with [ROADMAP.md](./ROADMAP.md).
- Improve documentation, examples, or test fixtures.

## Skill Authoring Requirements

Before opening a pull request, ensure your changes meet these standards:

1. **Naming**: Skill directories and `SKILL.md` `name` fields must use lowercase kebab-case and be prefixed with `sitefabric-` (except the root orchestrator `sitefabric`).
2. **Self-Contained**: All references, scripts, schemas, templates, and examples used by a skill must reside inside `skills/<skill-name>/` with zero external runtime dependencies.
3. **Progressive Disclosure**: Keep `SKILL.md` focused and concise; move large reference tables and checklists into `references/` or `registries/`.
4. **Standalone First**: General-purpose skills must work without requiring SiteFabric MCP or CLI connectivity.
5. **Public Distribution Safety**:
   - Never commit credentials, tokens, `.env` files, or real customer/production data.
   - Use fictional businesses and reserved domains (`example.com`, `example.com.au`) in fixtures and examples.
   - Never include internal infrastructure details or undocumented endpoints.
   - Do not copy proprietary or incompatibly licensed third-party skills.

## Local Development & Verification

Requires **Node.js 20+**.

```bash
# Validate SKILL.md frontmatter, links, and JSON schemas
npm run validate

# Regenerate catalog.json after adding or updating skills
npm run catalog

# Run the full automated test suite
npm test
```

## Pull Request Process

1. Fork the repository and create a feature branch from `main`.
2. Make your changes and add/update tests in `scripts/test-skills.mjs` or `tests/`.
3. Run `npm run validate`, `npm run catalog`, and `npm test` and confirm all checks pass.
4. Open a Pull Request using the PR template and describe what changed and how it was verified.
5. Follow [Semantic Versioning](./docs/versioning.md) and update [CHANGELOG.md](./CHANGELOG.md) under `[Unreleased]` for user-visible changes.
