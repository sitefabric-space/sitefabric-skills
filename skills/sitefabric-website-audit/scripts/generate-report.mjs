import fs from "node:fs";
import path from "node:path";
import { calculateScore } from "./score-audit.mjs";

export const REPORT_FILES = [
  "executive-summary.md",
  "website-completeness-report.md",
  "website-completeness-report.json",
  "business-profile.json",
  "existing-pages.json",
  "expected-pages.json",
  "missing-pages.json",
  "incomplete-pages.json",
  "content-gaps.json",
  "competitor-analysis.json",
  "recommended-sitemap.json",
  "priority-actions.json",
  "implementation-plan.md",
  "score-breakdown.json"
];

function slugifyId(str) {
  return String(str)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildChecksAndFindings(discovery, options = {}) {
  const mode = options.mode ?? "full";
  const checks = [];
  const findings = [];

  const {
    existingPages,
    expectedPages,
    missingPages,
    incompletePages,
    duplicateGroups,
    brokenLinks,
    orphanPages,
    hasSitemap,
    hasRobots,
    hasFavicon = false,
    favicon = { present: false, files: [], hasMetadataOrLinkTag: false },
    linkPreview = { hasOpenGraph: false, hasOgImage: false, hasTwitterCard: false },
    crmFormsConfigured
  } = discovery;

  // 1. Essential page availability (20)
  for (const ep of expectedPages.essential) {
    const isMissing = missingPages.essential.includes(ep);
    const covered = missingPages.coveredInParent.find((c) => c.page === ep);
    const id = `SF-AUD-PAGE-ESSENTIAL-${slugifyId(ep)}`;

    if (!isMissing && !covered) {
      checks.push({ id, category: "essential_pages", status: "PASS", severity: "info", title: `Essential page present: ${ep}` });
    } else if (covered) {
      checks.push({ id, category: "essential_pages", status: "PASS", severity: "info", title: `Essential content covered in ${covered.coveredIn}: ${ep}` });
    } else {
      const isCritical = ep === "home" || ep === "contact" || ep === "privacy-policy";
      checks.push({
        id,
        category: "essential_pages",
        status: "FAIL",
        severity: isCritical ? "critical" : "high",
        title: `Missing essential page: ${ep}`
      });
      findings.push({
        id,
        category: "essential_pages",
        severity: isCritical ? "critical" : "high",
        status: "FAIL",
        title: `Missing essential page: ${ep}`,
        description: `Expected essential page '${ep}' for category '${expectedPages.categoryId}' was not found as a dedicated route or adequately covered in a parent page.`,
        affectedPaths: [`/${ep}`],
        evidence: "Not present in local route inventory or in-page section detection.",
        recommendation: `Create a substantive '${ep}' page (or integrate its required sections cleanly if appropriate for site architecture).`,
        verified: true
      });
    }
  }

  // 2. Business-specific page coverage (15)
  const recTotal = expectedPages.recommended.length;
  const recPresent = recTotal - missingPages.recommended.length;
  const recStatus = recTotal === 0 ? "NOT_APPLICABLE" : recPresent === recTotal ? "PASS" : recPresent > 0 ? "PARTIAL" : "FAIL";
  checks.push({
    id: "SF-AUD-BIZ-RECOMMENDED-PAGES",
    category: "business_specific_pages",
    status: recStatus,
    severity: recStatus === "FAIL" ? "high" : "medium",
    title: "Business-specific recommended page coverage"
  });
  if (missingPages.recommended.length > 0) {
    findings.push({
      id: "SF-AUD-BIZ-RECOMMENDED-PAGES",
      category: "business_specific_pages",
      severity: recStatus === "FAIL" ? "high" : "medium",
      status: recStatus,
      title: `Missing ${missingPages.recommended.length} recommended category page(s)`,
      description: `Recommended pages for '${expectedPages.categoryName}' not yet detected: ${missingPages.recommended.join(", ")}.`,
      affectedPaths: missingPages.recommended.map((p) => `/${p}`),
      evidence: `${recPresent} of ${recTotal} recommended pages detected.`,
      recommendation: `Prioritize adding high-intent category pages (${missingPages.recommended.slice(0, 3).join(", ")}) or covering their key buyer questions in existing pages.`,
      verified: true
    });
  }

  // 3. Content depth and relevance (15)
  const placeholderPages = existingPages.filter((p) => p.placeholders.length > 0);
  const thinPages = existingPages.filter((p) => p.textLength < 80 && p.route !== "/404");

  checks.push({
    id: "SF-AUD-CONTENT-NO-PLACEHOLDERS",
    category: "content_depth",
    status: placeholderPages.length === 0 ? "PASS" : "FAIL",
    severity: placeholderPages.length > 0 ? "critical" : "info",
    title: "No placeholder text on pages"
  });
  if (placeholderPages.length > 0) {
    findings.push({
      id: "SF-AUD-CONTENT-NO-PLACEHOLDERS",
      category: "content_depth",
      severity: "critical",
      status: "FAIL",
      title: `Placeholder text detected on ${placeholderPages.length} page(s)`,
      description: "Pages contain unfinished placeholder markers such as Lorem ipsum, TODO, TBD, or Coming soon.",
      affectedPaths: placeholderPages.map((p) => p.route),
      evidence: placeholderPages.map((p) => `${p.route}: ${p.placeholders.join(", ")}`).join("; "),
      recommendation: "Replace all placeholder text with accurate, customer-useful business content before launch.",
      verified: true
    });
  }

  checks.push({
    id: "SF-AUD-CONTENT-NO-DUPLICATES",
    category: "content_depth",
    status: duplicateGroups.length === 0 ? "PASS" : "FAIL",
    severity: duplicateGroups.length > 0 ? "high" : "info",
    title: "No duplicate page content"
  });
  if (duplicateGroups.length > 0) {
    findings.push({
      id: "SF-AUD-CONTENT-NO-DUPLICATES",
      category: "content_depth",
      severity: "high",
      status: "FAIL",
      title: `Duplicate content across ${duplicateGroups.length} page group(s)`,
      description: "Multiple routes share identical normalized body text.",
      affectedPaths: duplicateGroups.flatMap((g) => g.routes),
      evidence: duplicateGroups.map((g) => g.routes.join(" == ")).join("; "),
      recommendation: "Differentiate each page with unique intent-specific information or consolidate redundant routes.",
      verified: true
    });
  }

  checks.push({
    id: "SF-AUD-CONTENT-DEPTH",
    category: "content_depth",
    status: existingPages.length === 0 ? "FAIL" : thinPages.length === 0 ? "PASS" : thinPages.length < existingPages.length ? "PARTIAL" : "FAIL",
    severity: thinPages.length > 0 ? "medium" : "info",
    title: "Substantive information coverage across pages"
  });
  if (thinPages.length > 0) {
    findings.push({
      id: "SF-AUD-CONTENT-DEPTH",
      category: "content_depth",
      severity: "medium",
      status: thinPages.length < existingPages.length ? "PARTIAL" : "FAIL",
      title: `${thinPages.length} thin or stub page(s) detected`,
      description: "Pages lack sufficient decision-making information for visitors.",
      affectedPaths: thinPages.map((p) => p.route),
      evidence: thinPages.map((p) => `${p.route} (${p.textLength} chars)`).join(", "),
      recommendation: "Expand thin pages with concrete inclusions, exclusions, answers to buyer questions, and next-step CTAs.",
      verified: true
    });
  }

  // 4. Individual page completeness (10)
  const completenessStatus =
    existingPages.length === 0
      ? "FAIL"
      : incompletePages.length === 0
        ? "PASS"
        : incompletePages.length < existingPages.length
          ? "PARTIAL"
          : "FAIL";
  checks.push({
    id: "SF-AUD-PAGE-COMPLETENESS",
    category: "page_completeness",
    status: completenessStatus,
    severity: incompletePages.length > 0 ? "medium" : "info",
    title: "Individual page section completeness"
  });
  if (incompletePages.length > 0) {
    findings.push({
      id: "SF-AUD-PAGE-COMPLETENESS",
      category: "page_completeness",
      severity: "medium",
      status: completenessStatus,
      title: `${incompletePages.length} page(s) have incomplete required sections or metadata`,
      description: "One or more pages are missing expected headings, metadata, or page-specific conversion/contact elements.",
      affectedPaths: incompletePages.map((p) => p.route),
      evidence: incompletePages.map((p) => `${p.route}: ${p.issues.join("; ")}`).join(" | "),
      recommendation: "Review incomplete-pages.json and complete each missing section.",
      verified: true
    });
  }

  // 5. Contact and business information (10)
  const contactPage = existingPages.find((p) => p.role === "contact");
  const anyPhone = existingPages.some((p) => p.hasPhone);
  const anyEmail = existingPages.some((p) => p.hasEmail);
  const contactStatus = !contactPage
    ? anyPhone || anyEmail
      ? "PARTIAL"
      : "FAIL"
    : contactPage.hasForm && (contactPage.hasPhone || contactPage.hasEmail) && contactPage.hasHours
      ? "PASS"
      : "PARTIAL";

  checks.push({
    id: "SF-AUD-CONTACT-COMPLETENESS",
    category: "contact_info",
    status: contactStatus,
    severity: contactStatus === "FAIL" ? "critical" : contactStatus === "PARTIAL" ? "medium" : "info",
    title: "Contact and business information completeness"
  });
  if (contactStatus !== "PASS") {
    findings.push({
      id: "SF-AUD-CONTACT-COMPLETENESS",
      category: "contact_info",
      severity: contactStatus === "FAIL" ? "critical" : "medium",
      status: contactStatus,
      title: "Contact page or business contact details are incomplete",
      description: "Visitors need accessible contact paths (form, phone/email, business hours, response expectations, and privacy notice).",
      affectedPaths: [contactPage?.route ?? "/contact"],
      evidence: contactPage
        ? `form=${contactPage.hasForm}, phone=${contactPage.hasPhone}, email=${contactPage.hasEmail}, hours=${contactPage.hasHours}`
        : "No dedicated Contact page found.",
      recommendation: "Complete the 14-point Contact Us checklist including form validation, response expectations, and business hours.",
      verified: true
    });
  }

  // 6. SEO readiness (10)
  const pagesWithTitleAndDesc = existingPages.filter((p) => p.title && p.metaDescription && p.route !== "/404");
  const nonUtilityCount = existingPages.filter((p) => p.route !== "/404").length;
  const metaStatus =
    nonUtilityCount === 0
      ? "FAIL"
      : pagesWithTitleAndDesc.length === nonUtilityCount
        ? "PASS"
        : pagesWithTitleAndDesc.length > 0
          ? "PARTIAL"
          : "FAIL";
  checks.push({
    id: "SF-AUD-SEO-METADATA",
    category: "seo_readiness",
    status: metaStatus,
    severity: metaStatus === "FAIL" ? "high" : metaStatus === "PARTIAL" ? "medium" : "info",
    title: "Route title and meta description coverage"
  });
  if (metaStatus !== "PASS") {
    findings.push({
      id: "SF-AUD-SEO-METADATA",
      category: "seo_readiness",
      severity: metaStatus === "FAIL" ? "high" : "medium",
      status: metaStatus,
      title: "Missing titles or meta descriptions on one or more routes",
      description: "Search engines and AI answer engines rely on unique route titles and descriptions.",
      affectedPaths: existingPages.filter((p) => (!p.title || !p.metaDescription) && p.route !== "/404").map((p) => p.route),
      evidence: `${pagesWithTitleAndDesc.length}/${nonUtilityCount} routes have both title and meta description.`,
      recommendation: "Add unique, intent-aligned titles and meta descriptions to every indexable route.",
      verified: true
    });
  }

  checks.push({
    id: "SF-AUD-SEO-SITEMAP-ROBOTS",
    category: "seo_readiness",
    status: hasSitemap && hasRobots ? "PASS" : hasSitemap || hasRobots ? "PARTIAL" : "FAIL",
    severity: !hasSitemap ? "medium" : "low",
    title: "Sitemap and robots.txt availability"
  });
  if (!hasSitemap || !hasRobots) {
    findings.push({
      id: "SF-AUD-SEO-SITEMAP-ROBOTS",
      category: "seo_readiness",
      severity: !hasSitemap ? "medium" : "low",
      status: hasSitemap || hasRobots ? "PARTIAL" : "FAIL",
      title: "Missing sitemap.xml or robots.txt configuration",
      description: `Detected sitemap=${hasSitemap}, robots=${hasRobots}.`,
      affectedPaths: ["/sitemap.xml", "/robots.txt"],
      evidence: "Checked public/ and app/ route files.",
      recommendation: "Provide both sitemap.xml and robots.txt (or configure @sitefabric/next automatic generation).",
      verified: true
    });
  }

  // Favicon & app icon check
  const faviconPresent = Boolean(hasFavicon || favicon?.present);
  checks.push({
    id: "SF-AUD-SEO-FAVICON",
    category: "seo_readiness",
    status: faviconPresent ? "PASS" : "FAIL",
    severity: faviconPresent ? "info" : "medium",
    title: "Favicon and app icon availability"
  });
  if (!faviconPresent) {
    findings.push({
      id: "SF-AUD-SEO-FAVICON",
      category: "seo_readiness",
      severity: "medium",
      status: "FAIL",
      title: "Missing favicon or app icon configuration",
      description: "Browser tabs, bookmarks, mobile home screens, and search snippets rely on a configured favicon or app icon.",
      affectedPaths: ["/favicon.ico", "/icon.png"],
      evidence: "No favicon/icon asset found in public/ or app/ and no icons metadata or <link rel=\"icon\"> tag detected.",
      recommendation: "Add a favicon asset (e.g., app/icon.png, app/favicon.ico, or public/favicon.ico) and/or configure metadata.icons / <link rel=\"icon\">.",
      verified: true
    });
  }

  // Social link preview (Open Graph & Twitter Card) check
  const ogPresent = Boolean(linkPreview?.hasOpenGraph);
  const ogImagePresent = Boolean(linkPreview?.hasOgImage);
  const twitterPresent = Boolean(linkPreview?.hasTwitterCard);
  const linkPreviewStatus =
    ogPresent && ogImagePresent && twitterPresent
      ? "PASS"
      : ogPresent || ogImagePresent || twitterPresent
        ? "PARTIAL"
        : "FAIL";
  checks.push({
    id: "SF-AUD-SEO-LINK-PREVIEW",
    category: "seo_readiness",
    status: linkPreviewStatus,
    severity: linkPreviewStatus === "FAIL" ? "medium" : linkPreviewStatus === "PARTIAL" ? "low" : "info",
    title: "Social link preview (Open Graph & Twitter Card) metadata"
  });
  if (linkPreviewStatus !== "PASS") {
    findings.push({
      id: "SF-AUD-SEO-LINK-PREVIEW",
      category: "seo_readiness",
      severity: linkPreviewStatus === "FAIL" ? "medium" : "low",
      status: linkPreviewStatus,
      title:
        linkPreviewStatus === "FAIL"
          ? "Missing social link preview metadata (Open Graph & Twitter Card)"
          : "Incomplete social link preview metadata (Open Graph / Twitter Card)",
      description:
        "Shared links on Slack, X, LinkedIn, WhatsApp, and iMessage require Open Graph (og:title, og:description, og:image) and Twitter Card metadata to render rich previews.",
      affectedPaths: ["/"],
      evidence: `openGraph=${ogPresent}, ogImage=${ogImagePresent}, twitterCard=${twitterPresent}.`,
      recommendation:
        "Configure openGraph (title, description, images) and twitter (card, title, description, images) metadata in root layout or HTML <head>.",
      verified: true
    });
  }

  // Competitor analysis is UNVERIFIED in standalone mode without live competitor URLs
  if (mode === "full" || mode === "competitors") {
    checks.push({
      id: "SF-AUD-COMPETITOR-BENCHMARK",
      category: "seo_readiness",
      status: "UNVERIFIED",
      severity: "info",
      title: "Live competitor URL benchmarking"
    });
    findings.push({
      id: "SF-AUD-COMPETITOR-BENCHMARK",
      category: "seo_readiness",
      severity: "info",
      status: "UNVERIFIED",
      title: "Live competitor pages not yet verified",
      description: "No live competitor URLs were supplied in standalone mode; 0 points awarded until verified.",
      affectedPaths: [],
      evidence: "Standalone mode without competitor URL inputs.",
      recommendation: "Supply 2-3 competitor URLs or run optional /competitor-profiling to verify live content gaps.",
      verified: false
    });
  }

  // 7. Conversion readiness (10)
  const anyForm = existingPages.some((p) => p.hasForm);
  const convStatus = anyForm && crmFormsConfigured ? "PASS" : anyForm ? "PARTIAL" : "FAIL";
  checks.push({
    id: "SF-AUD-CONVERSION-FORMS",
    category: "conversion_readiness",
    status: convStatus,
    severity: convStatus === "FAIL" ? "high" : convStatus === "PARTIAL" ? "low" : "info",
    title: "Lead capture form and CRM connectivity"
  });
  if (convStatus !== "PASS") {
    findings.push({
      id: "SF-AUD-CONVERSION-FORMS",
      category: "conversion_readiness",
      severity: convStatus === "FAIL" ? "high" : "low",
      status: convStatus,
      title: anyForm ? "Forms detected without verified SiteFabric CRM form schema" : "No lead capture or booking form detected",
      description: anyForm
        ? "HTML/JSX forms exist, but sitefabric.json does not declare synced CRM form schemas."
        : "No inquiry, quote, or booking form was detected in the project.",
      affectedPaths: ["/contact"],
      evidence: `anyForm=${anyForm}, crmFormsConfigured=${crmFormsConfigured}`,
      recommendation: anyForm
        ? "Connect forms via SiteFabricForm / sitefabric.json or verify backend submission handling."
        : "Add an accessible inquiry, quote, or booking form with validation and confirmation state.",
      verified: true
    });
  }

  // 8. Trust and policy information (5)
  const hasPrivacy = existingPages.some((p) => p.role === "privacy-policy");
  const hasTerms = existingPages.some((p) => p.role === "terms-and-conditions");
  const trustStatus = hasPrivacy && hasTerms ? "PASS" : hasPrivacy || hasTerms ? "PARTIAL" : "FAIL";
  checks.push({
    id: "SF-AUD-TRUST-POLICIES",
    category: "trust_policy",
    status: trustStatus,
    severity: !hasPrivacy ? "critical" : "medium",
    title: "Privacy Policy and Terms & Conditions availability"
  });
  if (trustStatus !== "PASS") {
    findings.push({
      id: "SF-AUD-TRUST-POLICIES",
      category: "trust_policy",
      severity: !hasPrivacy ? "critical" : "medium",
      status: trustStatus,
      title: "Incomplete legal and trust policy pages",
      description: `Detected privacy-policy=${hasPrivacy}, terms-and-conditions=${hasTerms}.`,
      affectedPaths: [!hasPrivacy ? "/privacy-policy" : null, !hasTerms ? "/terms-and-conditions" : null].filter(Boolean),
      evidence: "Checked route inventory.",
      recommendation: "Publish accurate Privacy Policy and Terms & Conditions pages linked from the site footer.",
      verified: true
    });
  }

  // 9. Navigation and internal linking (5)
  const navStatus =
    brokenLinks.length === 0 && orphanPages.length === 0
      ? "PASS"
      : brokenLinks.length > 0
        ? "FAIL"
        : "PARTIAL";
  checks.push({
    id: "SF-AUD-NAV-LINKING",
    category: "navigation_linking",
    status: navStatus,
    severity: brokenLinks.length > 0 ? "high" : orphanPages.length > 0 ? "medium" : "info",
    title: "Internal navigation and link integrity"
  });
  if (navStatus !== "PASS") {
    findings.push({
      id: "SF-AUD-NAV-LINKING",
      category: "navigation_linking",
      severity: brokenLinks.length > 0 ? "high" : "medium",
      status: navStatus,
      title: `Navigation issues: ${brokenLinks.length} broken link(s), ${orphanPages.length} orphan page(s)`,
      description: "Internal links should resolve to valid routes and important pages should be reachable from navigation.",
      affectedPaths: [...new Set([...brokenLinks.map((b) => b.to), ...orphanPages])],
      evidence: `brokenLinks=${JSON.stringify(brokenLinks.slice(0, 5))}, orphanPages=${JSON.stringify(orphanPages.slice(0, 5))}`,
      recommendation: "Fix broken internal hrefs and link orphan pages from header, footer, or hub pages.",
      verified: true
    });
  }

  return { checks, findings };
}

function severityToPriority(severity) {
  if (severity === "critical") return { priority: "P0", impact: "high", effort: "low" };
  if (severity === "high") return { priority: "P1", impact: "high", effort: "medium" };
  if (severity === "medium") return { priority: "P2", impact: "medium", effort: "medium" };
  return { priority: "P3", impact: "low", effort: "low" };
}

function renderScoreTable(scoreBreakdown) {
  const header = "| Category | Weight | Earned | Applicable | Verified |\n| --- | ---: | ---: | ---: | ---: |";
  const rows = scoreBreakdown.categories.map(
    (c) => `| ${c.label} | ${c.weight} | ${c.earnedPoints} | ${c.applicableChecks} | ${c.verifiedChecks} |`
  );
  return [header, ...rows].join("\n");
}

/**
 * Generate all 14 audit report files into <outputRoot>/reports/website-completeness/<timestamp>/.
 */
export function generateAuditReport(discovery, options = {}) {
  const timestamp =
    options.timestamp ??
    new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const mode = options.mode ?? "full";
  const outputRoot = path.resolve(options.outputRoot ?? discovery.projectDir);
  const reportDir = path.join(outputRoot, "reports", "website-completeness", timestamp);
  fs.mkdirSync(reportDir, { recursive: true });

  const generatedAt = new Date().toISOString();
  const auditId = `audit-${timestamp}`;
  const { checks, findings } = buildChecksAndFindings(discovery, { mode });
  const scoreBreakdown = calculateScore(checks);

  const priorityActions = {
    schemaVersion: "1.0.0",
    generatedAt,
    actions: findings
      .filter((f) => f.status !== "PASS")
      .map((f) => {
        const mapped = severityToPriority(f.severity);
        return {
          findingId: f.id,
          priority: mapped.priority,
          title: f.title,
          impact: mapped.impact,
          effort: mapped.effort,
          category: f.category,
          recommendation: f.recommendation
        };
      })
      .sort((a, b) => a.priority.localeCompare(b.priority))
  };

  const fullReport = {
    schemaVersion: "1.0.0",
    auditId,
    generatedAt,
    mode,
    executionModes: {
      standalone: true,
      mcpConnected: Boolean(options.mcpConnected),
      cliConnected: Boolean(options.cliConnected)
    },
    target: {
      name: discovery.businessProfile.businessName,
      sourceType: "local-project",
      websiteKey: discovery.sitefabricConfig?.websiteKey ?? "",
      domain: discovery.sitefabricConfig?.domain ?? ""
    },
    businessProfile: discovery.businessProfile,
    scoreBreakdown,
    summary: {
      existingPageCount: discovery.existingPages.length,
      expectedEssentialCount: discovery.expectedPages.essential.length,
      missingEssentialCount: discovery.missingPages.essential.length,
      incompletePageCount: discovery.incompletePages.length,
      criticalIssueCount: scoreBreakdown.criticalIssues.length
    },
    findings
  };

  const contentGaps = {
    schemaVersion: "1.0.0",
    categoryId: discovery.expectedPages.categoryId,
    industryContentRequirements: discovery.categoryDefinition.industryContentRequirements,
    customerExpectations: discovery.categoryDefinition.customerExpectations,
    duplicateGroups: discovery.duplicateGroups,
    placeholderPages: discovery.existingPages.filter((p) => p.placeholders.length > 0).map((p) => p.route),
    thinPages: discovery.existingPages.filter((p) => p.textLength < 80 && p.route !== "/404").map((p) => p.route)
  };

  const competitorAnalysis = {
    schemaVersion: "1.0.0",
    status: "UNVERIFIED",
    verified: false,
    note: "No live competitor URLs were supplied. Expected baseline derived from business category registry.",
    categoryBenchmarks: discovery.categoryDefinition.customerExpectations,
    competitorsInspected: []
  };

  const recommendedSitemap = {
    schemaVersion: "1.0.0",
    categoryId: discovery.expectedPages.categoryId,
    existingRoutes: discovery.existingPages.map((p) => p.route),
    recommendedNewRoutes: [
      ...discovery.missingPages.essential.map((p) => ({ route: `/${p}`, priority: "essential" })),
      ...discovery.missingPages.recommended.map((p) => ({ route: `/${p}`, priority: "recommended" }))
    ],
    coveredInParent: discovery.missingPages.coveredInParent
  };

  const statusBadge = (status) => {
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
  };

  const findingById = new Map(findings.map((f) => [f.id, f]));
  const detailedStatusTable = [
    `| Status | Category | Check ID | Check / Finding | Evidence / Action |`,
    `| :---: | --- | --- | --- | --- |`,
    ...checks.map((c) => {
      const f = findingById.get(c.id);
      const detail = f
        ? `${f.evidence ? `${f.evidence} — ` : ""}${f.recommendation}`
        : "Verified passing";
      return `| ${statusBadge(c.status)} | ${c.category} | \`${c.id}\` | ${c.title} | ${detail.replace(/\|/g, "\\|")} |`;
    })
  ].join("\n");

  const scoreTable = renderScoreTable(scoreBreakdown);
  const criticalMd =
    scoreBreakdown.criticalIssues.length === 0
      ? "None detected."
      : scoreBreakdown.criticalIssues.map((c) => `- **\`${c.id}\`**: ${c.title} (${c.category})`).join("\n");
  const actionRequiredTable =
    priorityActions.actions.length === 0
      ? "No pending actions — all verified checks passed."
      : [
          `| Priority | Finding ID | Action Required | Impact | Effort |`,
          `| :---: | --- | --- | :---: | :---: |`,
          ...priorityActions.actions.map(
            (a) =>
              `| **${a.priority}** | \`${a.findingId}\` | ${a.title} — ${a.recommendation.replace(/\|/g, "\\|")} | ${a.impact} | ${a.effort} |`
          )
        ].join("\n");

  const approvalChecklistItems = [];
  if (priorityActions.actions.some((a) => a.priority === "P0")) {
    approvalChecklistItems.push(
      "- [ ] **Approve P0 Critical Fixes**: Confirm creating or updating critical pages/policies and form endpoints before modifying source files."
    );
  }
  if (priorityActions.actions.some((a) => a.priority === "P1")) {
    approvalChecklistItems.push(
      "- [ ] **Approve P1 High-Impact Pages & Conversion Changes**: Confirm which missing SaaS/category pages and lead-capture integrations should be added now."
    );
  }
  if (priorityActions.actions.some((a) => a.priority === "P2")) {
    approvalChecklistItems.push(
      "- [ ] **Approve P2 Polish & Contact/SEO Updates**: Confirm business contact details (e.g., phone number, hours, SLA) and metadata updates."
    );
  }
  if (findings.some((f) => f.id === "SF-AUD-COMPETITOR-BENCHMARK")) {
    approvalChecklistItems.push(
      "- [ ] **Provide Competitor URLs (Optional P3)**: Supply 2–3 competitor URLs if you want live competitor gap verification."
    );
  }
  const approvalMd =
    approvalChecklistItems.length === 0
      ? "No further approvals required — all verified checks passed."
      : approvalChecklistItems.join("\n");

  const execSummaryMd = [
    `# Executive Summary — Website Completeness Audit`,
    ``,
    `- **Business**: ${discovery.businessProfile.businessName}`,
    `- **Category**: ${discovery.businessProfile.categoryName} (\`${discovery.businessProfile.categoryId}\`, source: ${discovery.businessProfile.categorySource})`,
    `- **Audit Mode**: \`${mode}\``,
    `- **Generated At**: ${generatedAt}`,
    `- **Overall Score**: **${scoreBreakdown.totalScore} / ${scoreBreakdown.maxPossibleScore}**`,
    `- **Verification Coverage**: **${scoreBreakdown.verificationCoverage.percentage}%** (${scoreBreakdown.verificationCoverage.verifiedChecks}/${scoreBreakdown.verificationCoverage.applicableChecks} applicable checks verified; ${scoreBreakdown.verificationCoverage.unverifiedChecks} unverified)`,
    `- **Status Counts**: 🟢 PASS (${scoreBreakdown.counts.PASS}) · 🟡 PARTIAL (${scoreBreakdown.counts.PARTIAL}) · 🔴 FAIL (${scoreBreakdown.counts.FAIL}) · ⚪ UNVERIFIED (${scoreBreakdown.counts.UNVERIFIED})`,
    ``,
    `## Score Breakdown`,
    ``,
    scoreTable,
    ``,
    `## Detailed Check-by-Check Status`,
    ``,
    detailedStatusTable,
    ``,
    `## Critical Issues`,
    ``,
    criticalMd,
    ``,
    `## Action Required`,
    ``,
    actionRequiredTable,
    ``,
    `## Approval Requirements`,
    ``,
    approvalMd,
    ``
  ].join("\n");

  const fullReportMd = [
    `# Website Completeness Report — ${discovery.businessProfile.businessName}`,
    ``,
    `- **Audit ID**: \`${auditId}\``,
    `- **Category**: ${discovery.businessProfile.categoryName} (\`${discovery.businessProfile.categoryId}\`)`,
    `- **Overall Score**: **${scoreBreakdown.totalScore} / ${scoreBreakdown.maxPossibleScore}**`,
    `- **Verification Coverage**: **${scoreBreakdown.verificationCoverage.percentage}%**`,
    `- **Status Counts**: 🟢 PASS (${scoreBreakdown.counts.PASS}) · 🟡 PARTIAL (${scoreBreakdown.counts.PARTIAL}) · 🔴 FAIL (${scoreBreakdown.counts.FAIL}) · ⚪ UNVERIFIED (${scoreBreakdown.counts.UNVERIFIED})`,
    ``,
    `## 1. Score Breakdown`,
    ``,
    scoreTable,
    ``,
    `## 2. Detailed Check-by-Check Status`,
    ``,
    detailedStatusTable,
    ``,
    `## 3. Missing Essential Pages`,
    ``,
    discovery.missingPages.essential.length === 0
      ? "All essential pages are present or covered in parent pages."
      : discovery.missingPages.essential.map((p) => `- \`/${p}\``).join("\n"),
    ``,
    `## 4. Incomplete Pages`,
    ``,
    discovery.incompletePages.length === 0
      ? "No incomplete pages flagged."
      : discovery.incompletePages.map((p) => `- \`${p.route}\`: ${p.issues.join("; ")}`).join("\n"),
    ``,
    `## 5. Action Required`,
    ``,
    actionRequiredTable,
    ``,
    `## 6. Approval Requirements`,
    ``,
    approvalMd,
    ``
  ].join("\n");

  const byPriority = (p) => {
    const items = priorityActions.actions.filter((a) => a.priority === p);
    return items.length === 0
      ? "None."
      : items.map((a) => `- **\`${a.findingId}\`**: ${a.title}\n  - Recommendation: ${a.recommendation}`).join("\n");
  };

  const implementationPlanMd = [
    `# Website Completeness Implementation Plan — ${discovery.businessProfile.businessName}`,
    ``,
    `- **Generated At**: ${generatedAt}`,
    `- **Baseline Score**: ${scoreBreakdown.totalScore} / ${scoreBreakdown.maxPossibleScore}`,
    ``,
    `## Phase 1 — Critical Fixes (P0)`,
    ``,
    byPriority("P0"),
    ``,
    `## Phase 2 — High-Impact Missing Pages & Conversion Gaps (P1)`,
    ``,
    byPriority("P1"),
    ``,
    `## Phase 3 — Content Depth, SEO & Completeness Polish (P2)`,
    ``,
    byPriority("P2"),
    ``,
    `## Phase 4 — Enhancements & Unverified Follow-Ups (P3)`,
    ``,
    byPriority("P3"),
    ``
  ].join("\n");

  const filesToWrite = {
    "executive-summary.md": execSummaryMd,
    "website-completeness-report.md": fullReportMd,
    "website-completeness-report.json": JSON.stringify(fullReport, null, 2) + "\n",
    "business-profile.json": JSON.stringify(discovery.businessProfile, null, 2) + "\n",
    "existing-pages.json": JSON.stringify({ schemaVersion: "1.0.0", pages: discovery.existingPages }, null, 2) + "\n",
    "expected-pages.json": JSON.stringify({ schemaVersion: "1.0.0", ...discovery.expectedPages }, null, 2) + "\n",
    "missing-pages.json": JSON.stringify({ schemaVersion: "1.0.0", ...discovery.missingPages }, null, 2) + "\n",
    "incomplete-pages.json": JSON.stringify({ schemaVersion: "1.0.0", pages: discovery.incompletePages }, null, 2) + "\n",
    "content-gaps.json": JSON.stringify(contentGaps, null, 2) + "\n",
    "competitor-analysis.json": JSON.stringify(competitorAnalysis, null, 2) + "\n",
    "recommended-sitemap.json": JSON.stringify(recommendedSitemap, null, 2) + "\n",
    "priority-actions.json": JSON.stringify(priorityActions, null, 2) + "\n",
    "implementation-plan.md": implementationPlanMd,
    "score-breakdown.json": JSON.stringify(scoreBreakdown, null, 2) + "\n"
  };

  for (const [name, content] of Object.entries(filesToWrite)) {
    fs.writeFileSync(path.join(reportDir, name), content, "utf8");
  }

  return {
    reportDir,
    auditId,
    files: Object.keys(filesToWrite),
    report: fullReport,
    scoreBreakdown
  };
}
