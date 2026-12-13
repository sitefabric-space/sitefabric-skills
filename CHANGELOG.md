# Changelog

All notable changes to **SiteFabric Skills** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-14

### Added
- Initial public release of the **SiteFabric AI Agent Skills** repository (`sitefabric-space/sitefabric-skills`).
- `skills/sitefabric` (`/sitefabric`) orchestrator skill for skill discovery, execution mode detection (Standalone, MCP, CLI), website context isolation, and intent routing.
- `skills/sitefabric-website-audit` (`/sitefabric-website-audit`) self-contained website completeness audit skill:
  - 40-category extensible business category registry (`registries/business-categories.json`) plus dynamic fallback analysis.
  - Standalone project discovery script (`scripts/discover-project.mjs`) supporting Next.js App Router, Pages Router, static HTML, `sitefabric.json`, and `sitemap.xml`.
  - Deterministic 100-point scoring engine (`scripts/score-audit.mjs`) with separate verification coverage tracking and independent critical issue detection.
  - 14-artifact report generator (`scripts/generate-report.mjs`) and audit comparison script (`scripts/compare-audits.mjs`).
  - JSON Schemas (Draft 2020-12), Markdown report templates, and sanitized fictional examples.
  - Optional non-bundled integration guidance for 16 complementary third-party skills.
- Repository validation scripts (`validate-skills.mjs`, `validate-schemas.mjs`), public skills catalog generator (`generate-catalog.mjs`), and automated test suite (`test-skills.mjs`) with 5 fictional business fixtures.
- Comprehensive documentation (`docs/`), `ROADMAP.md` (21 planned skills), GitHub Actions validation workflow, and GitHub issue/PR templates.
