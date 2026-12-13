# Versioning & Release Guidelines

**SiteFabric Skills** follows [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## Version Numbers (`MAJOR.MINOR.PATCH`)

- **MAJOR** (`X.0.0`): Breaking changes to JSON report schemas, scoring weights/statuses, skill names, or CLI script arguments.
- **MINOR** (`0.X.0`): New official skills, new business categories in the registry, new optional invocation modes, or additive schema fields.
- **PATCH** (`0.0.X`): Bug fixes, documentation improvements, scoring edge-case fixes, or typo corrections that preserve existing interfaces.

## Schema & Finding ID Stability

- Machine-readable report files include a `schemaVersion` field (currently `"1.0.0"`).
- Audit findings use stable, deterministic IDs prefixed with `SF-AUD-` (for example `SF-AUD-PAGE-MISSING-CONTACT`, `SF-AUD-CONTACT-NO-FORM`) so downstream tools, CI checks, and SiteFabric CRM integrations can track findings across releases.

## Release Checklist

1. Update `package.json` version and move `[Unreleased]` entries in [CHANGELOG.md](../CHANGELOG.md) under the new version heading with release date.
2. Run `npm run validate`, `npm run catalog`, and `npm test`.
3. Confirm `git status` is clean and no secrets or temporary files are staged.
4. Tag the release commit (`vX.Y.Z`) and publish GitHub release notes summarizing changes.
