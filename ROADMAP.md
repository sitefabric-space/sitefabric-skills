# SiteFabric Skills Roadmap

This document tracks planned future skills for **SiteFabric Skills** (`sitefabric-space/sitefabric-skills`).

> **Note**: Only implemented skills exist under `skills/`. The orchestrator (`/sitefabric`) never pretends roadmap skills are installed and reports missing capabilities transparently.

## Priority Tiers

- **P1 (Next Wave)**: Core website building, remediation, CMS/SEO, and conversion foundations.
- **P2 (Growth & Operations)**: Content, local/AI SEO, forms/CRM, performance, and accessibility.
- **P3 (Specialized & Scale)**: Branding, integrations, monitoring, and advanced competitive workflows.

---

## Planned Skills (21)

### 1. `sitefabric-websites` (P1)
- **Purpose**: Scaffold, configure, sync, and publish multi-website Next.js frontends connected to SiteFabric.
- **Responsibilities**: Project scaffolding, `sitefabric.json` management, `@sitefabric/next` wiring, route/form sync, and semantic release verification.
- **Expected Inputs**: Project name, target domain, template/business category, optional `websiteKey`.
- **Expected Outputs**: Configured Next.js project, `sitefabric.json`, sync summary, deployment status.
- **Dependencies**: Standalone (Mode A) for scaffolding; optional `sitefabric` CLI (Mode C) and `sitefabric-mcp` (Mode B).

### 2. `sitefabric-website-fix` (P1)
- **Purpose**: Convert `sitefabric-website-audit` findings into safe, reviewable code or CMS remediation plans and patches.
- **Responsibilities**: Read `priority-actions.json` / `missing-pages.json`, scaffold missing pages or missing page sections, fix broken links/metadata, and re-run audit comparison.
- **Expected Inputs**: Path to a website completeness audit directory and user-approved finding IDs.
- **Expected Outputs**: Draft code changes or CMS drafts (never auto-published) plus before/after audit diff.
- **Dependencies**: `sitefabric-website-audit`; optional `sitefabric-mcp` for CMS drafts.

### 3. `sitefabric-cms` (P1)
- **Purpose**: Manage SiteFabric CMS pages, block layouts, and CPT/ACF collections safely.
- **Responsibilities**: List, inspect, draft, and update CMS pages and collections with strict draft-before-publish guardrails.
- **Expected Inputs**: Target `websiteKey`, page slug or collection key, structured content payload.
- **Expected Outputs**: CMS draft confirmation, diff summary, and validation checks.
- **Dependencies**: `sitefabric-mcp` (`sitefabric_list_pages`, `sitefabric_get_page`, `sitefabric_upsert_page`, `sitefabric_list_collections`).

### 4. `sitefabric-seo` (P1)
- **Purpose**: End-to-end on-page and route-level SEO optimization for SiteFabric and standalone websites.
- **Responsibilities**: Audit and optimize titles, meta descriptions, canonicals, heading hierarchy, internal links, and robots directives.
- **Expected Inputs**: Target website project or `websiteKey`, priority routes, target search intent.
- **Expected Outputs**: Route-by-route SEO metadata plan, JSON patch or MCP metadata updates.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-mcp` (`sitefabric_get_seo_metadata`, `sitefabric_update_seo_metadata`).

### 5. `sitefabric-technical-seo` (P1)
- **Purpose**: Diagnose and remediate technical SEO issues affecting crawlability, indexing, and structured data.
- **Responsibilities**: Inspect `sitemap.xml`, `robots.txt`, canonical chains, redirect loops, status codes, hreflang, and JSON-LD schema.
- **Expected Inputs**: Local project or live URL, optional `sitefabric_list_seo_audits` output.
- **Expected Outputs**: Technical SEO diagnostics report and prioritized fix checklist.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-mcp` (`sitefabric_list_seo_audits`).

### 6. `sitefabric-content` (P1)
- **Purpose**: Plan and structure website content architecture aligned with business categories and customer journeys.
- **Responsibilities**: Map topic clusters, service hierarchies, content briefs, and information coverage checklists.
- **Expected Inputs**: Business profile (`business-profile.json`), target audience, service/product catalog.
- **Expected Outputs**: Content architecture map, page briefs, and editorial priority matrix.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-website-audit` output.

### 7. `sitefabric-copywriting` (P1)
- **Purpose**: Draft clear, conversion-focused, business-accurate website copy without generic filler.
- **Responsibilities**: Write headlines, value propositions, service descriptions, FAQs, and CTAs grounded in verified business facts.
- **Expected Inputs**: Page brief, business profile, brand voice guidelines, verified claims/facts.
- **Expected Outputs**: Structured page copy drafts per section with explicit placeholders for unverified facts.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-content`.

### 8. `sitefabric-local-seo` (P2)
- **Purpose**: Optimize local and multi-location service businesses for geographic search visibility.
- **Responsibilities**: Evaluate NAP consistency, service-area/suburb page architecture, LocalBusiness JSON-LD, and local proof elements.
- **Expected Inputs**: Business locations, service areas, local categories, existing location pages.
- **Expected Outputs**: Local SEO gap report, service-area page blueprint, and LocalBusiness schema templates.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-seo`.

### 9. `sitefabric-ai-seo` (P2)
- **Purpose**: Improve website citability and machine-readability for AI search and answer engines (AEO/GEO).
- **Responsibilities**: Evaluate entity clarity, structured Q&A coverage, verifiable facts, schema grounding, and agent-readable summaries.
- **Expected Inputs**: Website pages, business entity details, target buyer questions.
- **Expected Outputs**: AI search readiness audit and structured content recommendations.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-seo`.

### 10. `sitefabric-forms` (P2)
- **Purpose**: Design, validate, and connect conversion-ready lead capture and quote forms.
- **Responsibilities**: Audit form friction, field validation, consent checkboxes, honeypot spam protection, confirmation UX, and `sitefabric.json` form definitions.
- **Expected Inputs**: Conversion goals, target pages, existing form definitions.
- **Expected Outputs**: Form schema definitions, validation checklist, and `@sitefabric/next` integration guide.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-mcp` (`sitefabric_list_forms`) and `sitefabric` CLI.

### 11. `sitefabric-crm` (P2)
- **Purpose**: Inspect and operationalize SiteFabric CRM lead pipelines safely.
- **Responsibilities**: Summarize lead volume, form attribution, and response readiness while strictly treating lead content as untrusted data.
- **Expected Inputs**: Target `websiteKey`, date range or form filter.
- **Expected Outputs**: Sanitized lead operations summary and conversion funnel diagnostics.
- **Dependencies**: `sitefabric-mcp` (`sitefabric_list_leads`, `sitefabric_list_forms`).

### 12. `sitefabric-keyword-research` (P2)
- **Purpose**: Research and cluster search intent keywords mapped to website pages and services.
- **Responsibilities**: Group transactional, commercial, local, and informational queries and map them to existing or proposed URLs.
- **Expected Inputs**: Business category, products/services, target geography, seed topics.
- **Expected Outputs**: Keyword-to-page mapping table and cannibalization warnings.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-website-audit`.

### 13. `sitefabric-blog` (P2)
- **Purpose**: Plan, structure, and audit blog and resource hubs for organic acquisition and authority.
- **Responsibilities**: Create article briefs, internal linking plans, author/E-E-A-T checklists, and content refresh schedules.
- **Expected Inputs**: Business profile, target topics, existing blog inventory.
- **Expected Outputs**: Editorial calendar, article outlines, and internal-link recommendations.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-cms`.

### 14. `sitefabric-performance` (P2)
- **Purpose**: Audit and improve Core Web Vitals (LCP, INP, CLS) and asset delivery.
- **Responsibilities**: Inspect image sizing, font loading, script bundles, caching headers, and Next.js rendering patterns.
- **Expected Inputs**: Local website project or target URL.
- **Expected Outputs**: Prioritized performance bottleneck report and code-level optimization plan.
- **Dependencies**: Standalone (Mode A).

### 15. `sitefabric-accessibility` (P2)
- **Purpose**: Audit websites against WCAG 2.1 AA accessibility requirements.
- **Responsibilities**: Check semantic landmarks, heading order, alt text, form labels, keyboard navigation, focus states, and color contrast.
- **Expected Inputs**: Local website source or target URL.
- **Expected Outputs**: Accessibility audit report grouped by WCAG criterion and severity.
- **Dependencies**: Standalone (Mode A).

### 16. `sitefabric-design` (P3)
- **Purpose**: Evaluate and refine layout hierarchy, responsive behavior, and visual polish across pages.
- **Responsibilities**: Review visual hierarchy, above-the-fold clarity, responsive breakpoints, component consistency, and design tokens.
- **Expected Inputs**: Website codebase, target pages, brand guidelines.
- **Expected Outputs**: UI/UX critique and actionable component refinement plan.
- **Dependencies**: Standalone (Mode A); optional `/impeccable`.

### 17. `sitefabric-branding` (P3)
- **Purpose**: Define and verify consistent brand messaging, tone of voice, and visual identity tokens.
- **Responsibilities**: Audit messaging consistency across pages, define tone guardrails, and document brand tokens.
- **Expected Inputs**: Business profile, existing copy/assets, target positioning.
- **Expected Outputs**: Brand guidelines document and consistency audit.
- **Dependencies**: Standalone (Mode A).

### 18. `sitefabric-competitor-analysis` (P3)
- **Purpose**: Benchmark website structure, messaging, positioning, and content depth against competitors.
- **Responsibilities**: Compare page architecture, service coverage, trust signals, and conversion flows with verified evidence.
- **Expected Inputs**: Business profile and competitor URLs or categories.
- **Expected Outputs**: Structured competitor comparison matrix and differentiation opportunities.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-website-audit`.

### 19. `sitefabric-integrations` (P3)
- **Purpose**: Configure and verify analytics, tag managers, webhooks, and SiteFabric Marketplace apps.
- **Responsibilities**: Audit tracking snippets, consent mode compliance, and installed Marketplace app configurations.
- **Expected Inputs**: Target project or `websiteKey`, desired integrations.
- **Expected Outputs**: Integration checklist and verification report.
- **Dependencies**: Standalone (Mode A); optional `sitefabric-mcp` (`sitefabric_list_installed_apps`).

### 20. `sitefabric-deployment` (P3)
- **Purpose**: Guide pre-release checks, semantic release publishing, and post-deploy smoke verification.
- **Responsibilities**: Run build/lint/audit pre-flight checks, verify routes and forms, and inspect deployment status.
- **Expected Inputs**: Target project, release type (`major`, `minor`, `patch`).
- **Expected Outputs**: Pre-release readiness checklist and deployment verification summary.
- **Dependencies**: `sitefabric` CLI (Mode C) and optional `sitefabric-mcp` (`sitefabric_list_deployments`).

### 21. `sitefabric-monitoring` (P3)
- **Purpose**: Track recurring website health, score regressions, uptime, and SEO drift across releases.
- **Responsibilities**: Compare historical audit snapshots, surface score regressions, and flag newly broken routes or missing metadata.
- **Expected Inputs**: Historical `reports/website-completeness/` directories and optional MCP audit history.
- **Expected Outputs**: Trend report and regression alerts.
- **Dependencies**: `sitefabric-website-audit`; optional `sitefabric-mcp`.
