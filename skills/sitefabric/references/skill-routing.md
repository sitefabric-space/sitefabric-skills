# SiteFabric Skill Routing Reference

Route user requests strictly to implemented skills or verified platform capabilities.

## Implemented Skills

| User Intent Examples | Target Skill | Recommended Invocation |
| --- | --- | --- |
| "audit my website", "analyze this project", "website completeness" | `sitefabric-website-audit` | `/sitefabric-website-audit full` |
| "quick audit", "fast check" | `sitefabric-website-audit` | `/sitefabric-website-audit quick` |
| "check missing pages", "what pages do I need" | `sitefabric-website-audit` | `/sitefabric-website-audit pages` |
| "review website content", "check thin or duplicate content" | `sitefabric-website-audit` | `/sitefabric-website-audit content` |
| "identify SEO issues", "check SEO readiness" | `sitefabric-website-audit` | `/sitefabric-website-audit seo` |
| "compare against competitors", "competitor content gaps" | `sitefabric-website-audit` | `/sitefabric-website-audit competitors` |
| "check conversion readiness", "audit contact forms and CTAs" | `sitefabric-website-audit` | `/sitefabric-website-audit conversion` |
| "compare with last audit", "did our score improve" | `sitefabric-website-audit` | `/sitefabric-website-audit compare` |
| "give me an implementation plan" | `sitefabric-website-audit` | `/sitefabric-website-audit plan` |
| "audit https://example.com" | `sitefabric-website-audit` | `/sitefabric-website-audit https://example.com` |

## Disambiguation Rules

Ask a brief, direct clarification question when:
1. The workspace contains multiple website folders and none is specified.
2. Both a local project and a different live URL are mentioned without clarifying which is the primary target.
3. The user asks for a mutating CMS/CLI action (such as publishing) without confirming the target `websiteKey`.

## Reporting Unimplemented Capabilities

If the user asks for a roadmap capability not yet packaged as a skill (for example automated code patching via `sitefabric-website-fix`, dedicated `sitefabric-local-seo`, `sitefabric-performance`, or `sitefabric-deployment`):

1. State clearly that the dedicated skill is on the roadmap and not yet installed.
2. Offer the closest available implemented workflow (for example running `/sitefabric-website-audit seo` or `/sitefabric-website-audit plan`, or inspecting live metadata via MCP if Mode B is connected).
3. Never claim or simulate execution of a non-existent skill.
