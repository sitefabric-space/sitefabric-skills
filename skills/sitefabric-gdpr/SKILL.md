---
name: sitefabric-gdpr
description: >-
  GDPR privacy, cookie consent, tracker gating, and form compliance audit and
  implementation guide (/sitefabric-gdpr). Use when checking a website for GDPR
  readiness, cookie consent banners, third-party tracker gating (GA4, GTM, Meta
  Pixel), Privacy Policy data-subject rights (Articles 13/14), form privacy
  notices, or generating a traffic-light GDPR compliance report.
---

# SiteFabric GDPR Compliance Skill (`/sitefabric-gdpr`)

Audit any local website (Next.js App Router, Pages Router, or static HTML) for technical GDPR readiness — cookie consent, third-party script gating, Privacy Policy disclosures, data-controller transparency, and form consent — and generate a deterministic score with a traffic-light status table, prioritized Action Required list, and Approval Requirements checklist.

> **Disclaimer**: This skill performs technical privacy-engineering checks and code/content reviews. It does not constitute legal advice; consult qualified legal counsel for jurisdiction-specific compliance sign-off.

## Supported Invocations

- `/sitefabric-gdpr` (default full GDPR audit)
- `/sitefabric-gdpr audit` | `cookies` | `forms` | `policies` | `implement`

## Step-by-Step Workflow

### 0. Show Live Step-by-Step Progress UI

Whenever the host agent provides a task checklist or live status UI (such as `update_steps` and `update_focus` in Antigravity, or the equivalent task list in other agent clients), **initialize and update the checklist step by step**:

1. `Detect target website & tracking scripts`
2. `Check cookie consent banner & granular controls`
3. `Check third-party scripts & consent gating`
4. `Check Privacy Policy GDPR disclosures`
5. `Check form consent notices & data minimization`
6. `Generate GDPR traffic-light report & approval checklist`

### 1. Run Deterministic GDPR Audit Script

Execute the self-contained audit script inside this skill directory (emits `[1/6]`–`[6/6]` progress on `stderr` and machine-readable JSON on `stdout`; pass `--quiet` to suppress `stderr`):

```bash
node ./scripts/run-gdpr-audit.mjs --project <target-project-dir>
```

### 2. Review Findings Against Reference Checklist

Load [GDPR Technical Checklist](./references/gdpr-checklist.md) when reviewing findings or implementing fixes (cookie consent banner, script gating, Privacy Policy updates, or form consent controls).

### 3. Present Results & Obtain Approval Before Edits

Always present:
1. Overall GDPR Readiness Score (`0–100`) and status counts (`🟢 PASS`, `🟡 PARTIAL`, `🔴 FAIL`, `⚪ UNVERIFIED`).
2. Detailed Check-by-Check Traffic-Light Table (`SF-GDPR-*`).
3. Prioritized **Action Required** table (`P0`–`P3`).
4. **Approval Requirements** checklist — never modify source files, add cookie banners, or alter legal copy until the user explicitly approves.

## Outputs

Saved inside the target website project under `reports/gdpr-compliance/{timestamp}/`:
- `gdpr-report.md` — Executive summary, 🟢/🟡/🔴/⚪ status table, Action Required table, and Approval Requirements checklist
- `gdpr-report.json` — Structured machine-readable findings (`SF-GDPR-*`), detected trackers, and score breakdown

## Safety & Guardrails

- **Read-Only by Default**: Never edit source files, inject scripts, or modify legal pages during an audit.
- **No Fabricated Legal Claims**: Never invent a company registration number, DPO name, or physical address.
- **Website Isolation**: Scope all checks and output reports strictly to the confirmed target website directory.
