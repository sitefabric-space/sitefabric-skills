#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  "coverage",
  "reports"
]);

const TRACKER_PATTERNS = [
  { name: "Google Analytics / gtag", pattern: /\bgtag\s*\(|google-analytics\.com|G-[A-Z0-9]{6,}/i },
  { name: "Google Tag Manager", pattern: /googletagmanager\.com|GTM-[A-Z0-9]+/i },
  { name: "Meta / Facebook Pixel", pattern: /\bfbq\s*\(|connect\.facebook\.net/i },
  { name: "Hotjar", pattern: /static\.hotjar\.com|\bhj\s*\(/i },
  { name: "Microsoft Clarity", pattern: /clarity\.ms/i },
  { name: "Segment", pattern: /cdn\.segment\.com|analytics\.load/i },
  { name: "Mixpanel", pattern: /mixpanel/i },
  { name: "PostHog", pattern: /posthog/i },
  { name: "HubSpot Tracking", pattern: /js\.hs-scripts\.com|hs-analytics/i },
  { name: "LinkedIn Insight Tag", pattern: /snap\.licdn\.com|_linkedin_partner_id/i }
];

function parseArgs(argv) {
  const args = {
    project: process.cwd(),
    timestamp: undefined,
    outputRoot: undefined,
    quiet: false
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--project" && argv[i + 1]) args.project = argv[++i];
    else if (token === "--timestamp" && argv[i + 1]) args.timestamp = argv[++i];
    else if (token === "--output-root" && argv[i + 1]) args.outputRoot = argv[++i];
    else if (token === "--quiet") args.quiet = true;
  }
  return args;
}

function walkFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, result);
    else if (entry.isFile()) result.push(full);
  }
  return result;
}

function formatTimestamp(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

function statusBadge(status) {
  switch (status) {
    case "PASS":
      return "🟢 PASS";
    case "PARTIAL":
      return "🟡 PARTIAL";
    case "FAIL":
      return "🔴 FAIL";
    case "UNVERIFIED":
      return "⚪ UNVERIFIED";
    default:
      return "➖ N/A";
  }
}

export function runGdprAudit(projectDir, options = {}) {
  const absDir = path.resolve(projectDir);
  if (!fs.existsSync(absDir)) {
    throw new Error(`Target project directory does not exist: ${absDir}`);
  }

  const logProgress = (step, total, label, detail) => {
    if (options.quiet) return;
    if (typeof options.onProgress === "function") {
      options.onProgress(step, total, label, detail);
      return;
    }
    const suffix = detail ? ` (${detail})` : "";
    process.stderr.write(`[${step}/${total}] ${label}${suffix}\n`);
  };

  logProgress(1, 6, "Detect target website & tracking scripts", path.basename(absDir));
  const allFiles = walkFiles(absDir);
  const codeFiles = allFiles.filter((f) => /\.(tsx?|jsx?|html?|mdx?)$/i.test(f));

  const fileContents = codeFiles.map((f) => ({
    file: f,
    rel: path.relative(absDir, f).replace(/\\/g, "/"),
    content: fs.readFileSync(f, "utf8")
  }));

  const fullCorpus = fileContents.map((f) => f.content).join("\n");

  const detectedTrackers = [];
  for (const tracker of TRACKER_PATTERNS) {
    const matchedFiles = fileContents
      .filter((f) => tracker.pattern.test(f.content))
      .map((f) => f.rel);
    if (matchedFiles.length > 0) {
      detectedTrackers.push({ name: tracker.name, files: matchedFiles });
    }
  }

  logProgress(2, 6, "Check cookie consent banner & granular controls", `trackers=${detectedTrackers.length}`);
  const hasCookieBanner =
    /cookie\s*(consent|banner|preferences|settings)|CookieConsent|CookieBanner|accept\s+all.*reject|reject\s+(all|non-essential)/is.test(
      fullCorpus
    );
  const hasGranularConsent =
    /(reject\s+(all|non-essential)|decline\s+cookies|essential\s+only|manage\s+cookies|cookie\s+preferences)/i.test(
      fullCorpus
    );

  logProgress(3, 6, "Check third-party scripts & consent gating", detectedTrackers.map((t) => t.name).join(", ") || "none detected");
  const hasConsentGating =
    /consent\s*mode|analytics_storage|ad_storage|hasConsent|cookieConsent/i.test(fullCorpus);

  logProgress(4, 6, "Check Privacy Policy GDPR disclosures", "Scanning privacy & legal routes");
  const privacyFiles = fileContents.filter((f) => /(^|\/)(privacy|legal\/privacy)/i.test(f.rel));
  const privacyCorpus = privacyFiles.map((f) => f.content).join("\n");
  const hasPrivacyPolicy = privacyFiles.length > 0;
  const hasDataController =
    hasPrivacyPolicy &&
    /\b(data\s+controller|llc|ltd|inc\.|gmbh|operated\s+by)\b/i.test(privacyCorpus) &&
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(privacyCorpus);
  const hasSubjectRights =
    hasPrivacyPolicy &&
    /\b(gdpr|right\s+to\s+access|erasure|deletion|data\s+retention|your\s+rights|opt[-\s]?out)\b/i.test(privacyCorpus);
  const hasCookieDisclosure =
    hasPrivacyPolicy && /\b(cookie|cookies|session\s+storage|local\s+storage)\b/i.test(privacyCorpus);
  const hasSecurityDisclosure =
    /\b(encryption|https|tls|data\s+isolation|security|stripe)\b/i.test(privacyCorpus || fullCorpus);

  logProgress(5, 6, "Check form consent notices & data minimization", "Inspecting <form> components");
  const formFiles = fileContents.filter((f) => /<form\b|SiteFabricForm/i.test(f.content));
  const hasForms = formFiles.length > 0;
  const formsWithPrivacyNotice = formFiles.filter((f) => /\bprivacy\b/i.test(f.content));
  const preCheckedMarketing = formFiles.some((f) =>
    /<input[^>]+type=["']checkbox["'][^>]+(defaultChecked|checked)[^>]*>[\s\S]{0,120}(newsletter|marketing|promotions)/i.test(
      f.content
    )
  );

  // Build deterministic checks
  const checks = [];

  checks.push({
    id: "SF-GDPR-PRIVACY-POLICY",
    category: "Policy & Transparency",
    priority: "P0",
    weight: 20,
    status: hasPrivacyPolicy ? "PASS" : "FAIL",
    title: "Privacy Policy availability",
    evidence: hasPrivacyPolicy
      ? `Found in ${privacyFiles.map((f) => f.rel).join(", ")}`
      : "No dedicated Privacy Policy route found.",
    recommendation: "Publish a publicly accessible Privacy Policy linked from the global footer."
  });

  checks.push({
    id: "SF-GDPR-DATA-CONTROLLER",
    category: "Policy & Transparency",
    priority: "P0",
    weight: 15,
    status: hasDataController ? "PASS" : hasPrivacyPolicy ? "PARTIAL" : "FAIL",
    title: "Data Controller identity & privacy contact",
    evidence: hasDataController
      ? "Legal entity / Data Controller and contact email detected in Privacy Policy."
      : "Missing explicit Data Controller entity or privacy contact email in Privacy Policy.",
    recommendation: "State the legal entity acting as Data Controller and provide a dedicated privacy contact email."
  });

  checks.push({
    id: "SF-GDPR-SUBJECT-RIGHTS",
    category: "Data Subject Rights",
    priority: "P1",
    weight: 15,
    status: hasSubjectRights ? "PASS" : hasPrivacyPolicy ? "PARTIAL" : "FAIL",
    title: "GDPR Data Subject Rights & retention disclosures",
    evidence: hasSubjectRights
      ? "Data retention and user rights (access, deletion/erasure, opt-out) detected."
      : "Missing explicit data subject rights or retention period disclosures.",
    recommendation: "Document access, rectification, erasure, portability, objection rights, and retention periods (GDPR Arts. 13–14)."
  });

  checks.push({
    id: "SF-GDPR-COOKIE-POLICY",
    category: "Cookies & Trackers",
    priority: "P1",
    weight: 10,
    status: hasCookieDisclosure ? "PASS" : "FAIL",
    title: "Cookie & browser storage disclosure",
    evidence: hasCookieDisclosure
      ? "Cookie and session/local storage section detected in Privacy Policy."
      : "No cookie or browser storage disclosure found in Privacy Policy.",
    recommendation: "Add a Cookies & Session Storage section detailing strictly necessary vs. optional cookies."
  });

  const cookieConsentStatus =
    detectedTrackers.length === 0
      ? hasCookieBanner
        ? "PASS"
        : "PARTIAL"
      : hasCookieBanner && hasGranularConsent
        ? "PASS"
        : hasCookieBanner
          ? "PARTIAL"
          : "FAIL";

  checks.push({
    id: "SF-GDPR-COOKIE-CONSENT",
    category: "Cookies & Trackers",
    priority: detectedTrackers.length > 0 ? "P0" : "P2",
    weight: 15,
    status: cookieConsentStatus,
    title: "Cookie consent banner & granular opt-in/reject controls",
    evidence:
      detectedTrackers.length === 0 && !hasCookieBanner
        ? "Zero third-party trackers detected; no cookie banner present (verify strictly necessary cookies only)."
        : `banner=${hasCookieBanner}, granularReject=${hasGranularConsent}, trackers=${detectedTrackers.length}`,
    recommendation:
      detectedTrackers.length > 0
        ? "Add an opt-in cookie consent banner with equal Accept / Reject Non-Essential controls and a footer Cookie Preferences link."
        : "If you add analytics or marketing cookies later, implement an opt-in cookie consent banner before firing non-essential scripts."
  });

  const trackerGatingStatus =
    detectedTrackers.length === 0
      ? "PASS"
      : hasConsentGating
        ? "PASS"
        : "FAIL";

  checks.push({
    id: "SF-GDPR-TRACKER-GATING",
    category: "Cookies & Trackers",
    priority: "P0",
    weight: 10,
    status: trackerGatingStatus,
    title: "Third-party tracker consent gating",
    evidence:
      detectedTrackers.length === 0
        ? "No third-party analytics or ad-pixel scripts detected in source."
        : `Detected ${detectedTrackers.map((t) => t.name).join(", ")}; consentGating=${hasConsentGating}.`,
    recommendation: "Gate all non-essential third-party scripts behind explicit user consent (or Google Consent Mode v2 denied by default)."
  });

  const formConsentStatus = !hasForms
    ? "NOT_APPLICABLE"
    : formsWithPrivacyNotice.length === formFiles.length && !preCheckedMarketing
      ? "PASS"
      : formsWithPrivacyNotice.length > 0 && !preCheckedMarketing
        ? "PARTIAL"
        : "FAIL";

  checks.push({
    id: "SF-GDPR-FORM-CONSENT",
    category: "Forms & Data Minimization",
    priority: "P1",
    weight: 10,
    status: formConsentStatus,
    title: "Form privacy notices & unbundled consent",
    evidence: !hasForms
      ? "No HTML <form> components detected."
      : `${formsWithPrivacyNotice.length}/${formFiles.length} form file(s) reference privacy notice; preCheckedMarketing=${preCheckedMarketing}.`,
    recommendation: "Display a Privacy Policy notice near every form submit button and never pre-tick marketing consent checkboxes."
  });

  checks.push({
    id: "SF-GDPR-SECURITY-TLS",
    category: "Data Security",
    priority: "P2",
    weight: 5,
    status: hasSecurityDisclosure ? "PASS" : "PARTIAL",
    title: "Security, encryption & processor transparency",
    evidence: hasSecurityDisclosure
      ? "Security, data isolation, or payment processor disclosures detected."
      : "Limited security / encryption disclosures found.",
    recommendation: "Document HTTPS/TLS encryption, access isolation, and sub-processors (e.g., Stripe, OAuth providers)."
  });

  // Compute weighted score (0-100) excluding NOT_APPLICABLE
  let maxWeight = 0;
  let earnedWeight = 0;
  const counts = { PASS: 0, PARTIAL: 0, FAIL: 0, NOT_APPLICABLE: 0, UNVERIFIED: 0 };

  for (const c of checks) {
    counts[c.status] = (counts[c.status] ?? 0) + 1;
    if (c.status === "NOT_APPLICABLE") continue;
    maxWeight += c.weight;
    if (c.status === "PASS") earnedWeight += c.weight;
    else if (c.status === "PARTIAL") earnedWeight += c.weight * 0.5;
  }

  const totalScore = maxWeight === 0 ? 0 : Math.round((earnedWeight / maxWeight) * 10000) / 100;
  const actionable = checks
    .filter((c) => c.status === "FAIL" || c.status === "PARTIAL")
    .sort((a, b) => a.priority.localeCompare(b.priority));

  const timestamp = options.timestamp ?? formatTimestamp();
  const outputRoot = options.outputRoot ?? absDir;
  const reportDir = path.join(outputRoot, "reports", "gdpr-compliance", timestamp);
  fs.mkdirSync(reportDir, { recursive: true });

  logProgress(6, 6, "Generate GDPR traffic-light report & approval checklist", `score=${totalScore}/100`);

  const reportJson = {
    schemaVersion: "1.0.0",
    auditId: `gdpr-${timestamp}`,
    generatedAt: new Date().toISOString(),
    targetDir: absDir,
    totalScore,
    maxPossibleScore: 100,
    counts,
    detectedTrackers,
    checks,
    actionRequired: actionable.map((c) => ({
      priority: c.priority,
      id: c.id,
      status: c.status,
      title: c.title,
      recommendation: c.recommendation
    }))
  };

  const statusTable = [
    `| Status | Category | Check ID | Check | Evidence / Action |`,
    `| :---: | --- | --- | --- | --- |`,
    ...checks.map(
      (c) =>
        `| ${statusBadge(c.status)} | ${c.category} | \`${c.id}\` | ${c.title} | ${c.evidence.replace(/\|/g, "\\|")} |`
    )
  ].join("\n");

  const actionTable =
    actionable.length === 0
      ? "No pending GDPR actions — all applicable checks passed."
      : [
          `| Priority | Check ID | Status | Action Required |`,
          `| :---: | --- | :---: | --- |`,
          ...actionable.map(
            (c) =>
              `| **${c.priority}** | \`${c.id}\` | ${statusBadge(c.status)} | ${c.title} — ${c.recommendation.replace(/\|/g, "\\|")} |`
          )
        ].join("\n");

  const approvalChecklist =
    actionable.length === 0
      ? "No approvals required — all applicable checks passed."
      : [
          "- [ ] **Approve Cookie Consent Behavior**: Confirm whether to add an interactive Cookie Consent banner & footer preferences modal (required if non-essential analytics/ads are enabled).",
          "- [ ] **Approve Legal Copy Updates**: Confirm any edits to Privacy Policy / Data Controller / DSAR contact details before modifying legal pages.",
          "- [ ] **Legal Counsel Sign-Off**: Technical checks passed/flagged above do not replace jurisdiction-specific legal review."
        ].join("\n");

  const reportMd = [
    `# GDPR Technical Readiness Report`,
    ``,
    `- **Target**: \`${path.basename(absDir)}\``,
    `- **Generated At**: ${reportJson.generatedAt}`,
    `- **GDPR Readiness Score**: **${totalScore} / 100**`,
    `- **Status Counts**: 🟢 PASS (${counts.PASS}) · 🟡 PARTIAL (${counts.PARTIAL}) · 🔴 FAIL (${counts.FAIL}) · ➖ N/A (${counts.NOT_APPLICABLE})`,
    `- **Third-Party Trackers Detected**: ${detectedTrackers.length === 0 ? "None" : detectedTrackers.map((t) => t.name).join(", ")}`,
    ``,
    `## Detailed Check-by-Check Status`,
    ``,
    statusTable,
    ``,
    `## Action Required`,
    ``,
    actionTable,
    ``,
    `## Approval Requirements`,
    ``,
    approvalChecklist,
    ``
  ].join("\n");

  fs.writeFileSync(path.join(reportDir, "gdpr-report.json"), JSON.stringify(reportJson, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(reportDir, "gdpr-report.md"), reportMd, "utf8");

  return {
    auditId: reportJson.auditId,
    reportDir,
    totalScore,
    maxPossibleScore: 100,
    counts,
    detectedTrackers: detectedTrackers.map((t) => t.name),
    filesGenerated: ["gdpr-report.md", "gdpr-report.json"]
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const args = parseArgs(process.argv.slice(2));
  const result = runGdprAudit(args.project, {
    timestamp: args.timestamp,
    outputRoot: args.outputRoot,
    quiet: args.quiet
  });
  console.log(JSON.stringify(result, null, 2));
}
