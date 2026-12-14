import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { validateAllSkills } from "../../scripts/validate-skills.mjs";
import { validateRepoSchemas, validateAgainstSchema } from "../../scripts/validate-schemas.mjs";
import { buildCatalog } from "../../scripts/generate-catalog.mjs";
import { calculateScore, SCORE_CATEGORIES } from "../../skills/sitefabric-website-audit/scripts/score-audit.mjs";
import { discoverProject } from "../../skills/sitefabric-website-audit/scripts/discover-project.mjs";
import { generateAuditReport, REPORT_FILES } from "../../skills/sitefabric-website-audit/scripts/generate-report.mjs";
import { compareAudits } from "../../skills/sitefabric-website-audit/scripts/compare-audits.mjs";
import { runGdprAudit } from "../../skills/sitefabric-gdpr/scripts/run-gdpr-audit.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const FIXTURES_DIR = path.join(REPO_ROOT, "tests/fixtures");
const SCHEMAS_DIR = path.join(REPO_ROOT, "skills/sitefabric-website-audit/schemas");

test("1. SKILL.md frontmatter, naming conventions, and relative self-contained links", () => {
  const res = validateAllSkills();
  assert.equal(res.ok, true, `Skill validation errors: ${res.errors.join("; ")}`);
  const names = res.validated.map((s) => s.name);
  assert.ok(names.includes("sitefabric"));
  assert.ok(names.includes("sitefabric-website-audit"));
  assert.ok(names.includes("sitefabric-gdpr"));
});

test("2. JSON files, 40-category registry, and JSON Schema validation", () => {
  const res = validateRepoSchemas();
  assert.equal(res.ok, true, `Schema validation errors: ${res.errors.join("; ")}`);
  assert.ok(res.categoryCount >= 40, `Expected >=40 categories, got ${res.categoryCount}`);

  const catalog = buildCatalog();
  assert.equal(catalog.skills.length, 3);
});

test("3. Business category discovery produces distinct requirements across all 5 fixtures", () => {
  const cases = [
    { dir: "melbourne-house-cleaning", expectedId: "house-cleaning" },
    { dir: "car-detailing", expectedId: "car-detailing" },
    { dir: "ecommerce-store", expectedId: "e-commerce" },
    { dir: "saas-platform", expectedId: "saas" },
    { dir: "logistics-freight", expectedId: "logistics" }
  ];

  const essentialSets = new Set();

  for (const c of cases) {
    const disc = discoverProject(path.join(FIXTURES_DIR, c.dir));
    assert.equal(
      disc.businessProfile.categoryId,
      c.expectedId,
      `Fixture ${c.dir} classified as ${disc.businessProfile.categoryId}, expected ${c.expectedId}`
    );
    assert.equal(disc.businessProfile.categorySource, "registry");
    essentialSets.add(JSON.stringify(disc.expectedPages.essential));
  }

  // All 5 distinct industries must produce 5 distinct expected page sets
  assert.equal(essentialSets.size, 5, "Each of the 5 business fixtures must produce distinct expected pages");
});

test("4. Missing page detection, covered-in-parent recognition, incomplete pages, placeholders & duplicates", () => {
  const disc = discoverProject(path.join(FIXTURES_DIR, "melbourne-house-cleaning"));

  // Privacy policy is missing
  assert.ok(disc.missingPages.essential.includes("privacy-policy"));

  // FAQs and Reviews are embedded on Home page -> recognized as covered-in-parent, not missing!
  assert.ok(
    disc.missingPages.coveredInParent.some((c) => c.page === "faqs" && c.coveredIn === "/"),
    "FAQs on homepage should be recognized as covered-in-parent"
  );
  assert.ok(!disc.missingPages.essential.includes("faqs"));

  // Placeholder detected on /about
  const aboutPage = disc.existingPages.find((p) => p.route === "/about");
  assert.ok(aboutPage && aboutPage.placeholders.length > 0, "Expected placeholder detection on /about");

  // Incomplete Contact Us page flagged
  const incompleteContact = disc.incompletePages.find((p) => p.route === "/contact");
  assert.ok(incompleteContact, "Expected incomplete Contact Us page to be flagged");
  assert.ok(incompleteContact.issues.some((i) => /business hours/i.test(i)));

  // Duplicate content detected between /services and /spring-clean-copy
  assert.equal(disc.duplicateGroups.length, 1);
  assert.ok(disc.duplicateGroups[0].routes.includes("/services"));
  assert.ok(disc.duplicateGroups[0].routes.includes("/spring-clean-copy"));
});

test("5. Deterministic scoring engine: weights sum to 100, empty, NA exclusion, UNVERIFIED=0, critical issues independent", () => {
  const totalWeight = SCORE_CATEGORIES.reduce((s, c) => s + c.weight, 0);
  assert.equal(totalWeight, 100);

  // Empty audit
  const empty = calculateScore([]);
  assert.equal(empty.totalScore, 0);
  assert.equal(empty.maxPossibleScore, 0);
  assert.equal(empty.verificationCoverage.percentage, 0);
  assert.equal(empty.criticalIssues.length, 0);

  // Partially verified + NOT_APPLICABLE + critical FAIL
  const partial = calculateScore([
    { id: "SF-AUD-1", category: "essential_pages", status: "PASS" },
    { id: "SF-AUD-2", category: "essential_pages", status: "PARTIAL" },
    { id: "SF-AUD-3", category: "essential_pages", status: "NOT_APPLICABLE" },
    { id: "SF-AUD-4", category: "seo_readiness", status: "UNVERIFIED" },
    { id: "SF-AUD-5", category: "trust_policy", status: "FAIL", severity: "critical", title: "Missing privacy policy" }
  ]);

  // essential_pages: (1 + 0.5) / 2 * 20 = 15 (NA excluded)
  // seo_readiness: 0 / 1 * 10 = 0 (UNVERIFIED awards 0 points!)
  // trust_policy: 0 / 1 * 5 = 0
  assert.equal(partial.totalScore, 15);
  assert.equal(partial.maxPossibleScore, 35);
  assert.equal(partial.verificationCoverage.applicableChecks, 4);
  assert.equal(partial.verificationCoverage.verifiedChecks, 3);
  assert.equal(partial.verificationCoverage.unverifiedChecks, 1);
  assert.equal(partial.verificationCoverage.percentage, 75);
  assert.equal(partial.criticalIssues.length, 1);
  assert.equal(partial.criticalIssues[0].id, "SF-AUD-5");
});

test("6. Full 14-file report generation and JSON Schema conformance", () => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), "sf-audit-report-"));
  try {
    const disc = discoverProject(path.join(FIXTURES_DIR, "ecommerce-store"));
    const res = generateAuditReport(disc, {
      mode: "full",
      timestamp: "2026-12-14T00-00-00",
      outputRoot: tmpOut
    });

    assert.equal(res.files.length, 14);
    for (const fileName of REPORT_FILES) {
      assert.ok(fs.existsSync(path.join(res.reportDir, fileName)), `Missing report file: ${fileName}`);
    }

    const reportSchema = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, "website-completeness-report.schema.json"), "utf8"));
    const profileSchema = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, "business-profile.schema.json"), "utf8"));
    const scoreSchema = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, "score-breakdown.schema.json"), "utf8"));
    const actionsSchema = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, "priority-actions.schema.json"), "utf8"));

    const reportData = JSON.parse(fs.readFileSync(path.join(res.reportDir, "website-completeness-report.json"), "utf8"));
    const profileData = JSON.parse(fs.readFileSync(path.join(res.reportDir, "business-profile.json"), "utf8"));
    const scoreData = JSON.parse(fs.readFileSync(path.join(res.reportDir, "score-breakdown.json"), "utf8"));
    const actionsData = JSON.parse(fs.readFileSync(path.join(res.reportDir, "priority-actions.json"), "utf8"));

    assert.deepEqual(validateAgainstSchema(reportData, reportSchema), []);
    assert.deepEqual(validateAgainstSchema(profileData, profileSchema), []);
    assert.deepEqual(validateAgainstSchema(scoreData, scoreSchema), []);
    assert.deepEqual(validateAgainstSchema(actionsData, actionsSchema), []);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
});

test("7. Previous audit comparison detects score improvement, added pages, and resolved findings", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-audit-compare-"));
  const projectCopy = path.join(tmpDir, "site");
  fs.cpSync(path.join(FIXTURES_DIR, "melbourne-house-cleaning"), projectCopy, { recursive: true });

  try {
    const disc1 = discoverProject(projectCopy);
    const run1 = generateAuditReport(disc1, { timestamp: "2026-12-14T00-00-01", outputRoot: projectCopy });

    // Add missing privacy-policy page and re-run audit
    fs.mkdirSync(path.join(projectCopy, "app/privacy-policy"), { recursive: true });
    fs.writeFileSync(
      path.join(projectCopy, "app/privacy-policy/page.tsx"),
      `export const metadata = { title: "Privacy Policy", description: "How we protect your data." };
       export default function Privacy() { return <div><h1>Privacy Policy</h1><p>We handle customer inquiries responsibly and never sell personal data. Contact privacy@baysidesparkle.example.com.au.</p></div>; }`
    );

    const disc2 = discoverProject(projectCopy);
    const run2 = generateAuditReport(disc2, { timestamp: "2026-12-14T00-00-02", outputRoot: projectCopy });

    const diff = compareAudits(run1.reportDir, run2.reportDir);
    assert.ok(diff.scoreDelta > 0, `Expected positive scoreDelta, got ${diff.scoreDelta}`);
    assert.ok(diff.addedPages.includes("/privacy-policy"));
    assert.ok(
      diff.resolvedFindings.some((f) => f.id === "SF-AUD-PAGE-ESSENTIAL-PRIVACY-POLICY"),
      "Expected missing privacy policy finding to be resolved"
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("8. Standalone execution works outside the source repository with zero external dependencies", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-standalone-skill-"));
  const installedSkillDir = path.join(tmpDir, "installed-skills/sitefabric-website-audit");
  const outRoot = path.join(tmpDir, "audit-out");

  try {
    fs.cpSync(path.join(REPO_ROOT, "skills/sitefabric-website-audit"), installedSkillDir, { recursive: true });
    fs.mkdirSync(outRoot, { recursive: true });

    const runScript = path.join(installedSkillDir, "scripts/run-audit.mjs");
    const proc = spawnSync(
      process.execPath,
      [runScript, "--project", path.join(FIXTURES_DIR, "saas-platform"), "--output-root", outRoot, "--mode", "quick"],
      { encoding: "utf8", cwd: tmpDir }
    );

    assert.equal(proc.status, 0, `Standalone script failed: ${proc.stderr}`);
    const parsed = JSON.parse(proc.stdout);
    assert.equal(parsed.categoryId, "saas");
    assert.equal(parsed.filesGenerated, 14);
    assert.ok(fs.existsSync(path.join(parsed.reportDir, "executive-summary.md")));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("9. Favicon and social link preview (Open Graph & Twitter Card) checks detect present vs missing", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-favicon-og-"));
  const missingSite = path.join(tmpDir, "missing-site");
  const completeSite = path.join(tmpDir, "complete-site");
  const outRoot = path.join(tmpDir, "out");

  try {
    // Project missing favicon & link previews
    fs.mkdirSync(path.join(missingSite, "app"), { recursive: true });
    fs.writeFileSync(
      path.join(missingSite, "app/page.tsx"),
      `export const metadata = { title: "Acme SaaS", description: "Cloud software for teams." };
       export default function Home() { return <main><h1>Acme SaaS</h1><p>Cloud software platform for teams.</p></main>; }`,
      "utf8"
    );

    const discMissing = discoverProject(missingSite);
    assert.equal(discMissing.hasFavicon, false);
    assert.equal(discMissing.linkPreview.hasOpenGraph, false);
    assert.equal(discMissing.linkPreview.hasOgImage, false);
    assert.equal(discMissing.linkPreview.hasTwitterCard, false);

    const runMissing = generateAuditReport(discMissing, { timestamp: "2026-12-14T00-01-01", outputRoot: outRoot });
    const missingReport = JSON.parse(
      fs.readFileSync(path.join(runMissing.reportDir, "website-completeness-report.json"), "utf8")
    );
    assert.ok(
      missingReport.findings.some((f) => f.id === "SF-AUD-SEO-FAVICON" && f.status === "FAIL"),
      "Expected SF-AUD-SEO-FAVICON FAIL finding"
    );
    assert.ok(
      missingReport.findings.some((f) => f.id === "SF-AUD-SEO-LINK-PREVIEW" && f.status === "FAIL"),
      "Expected SF-AUD-SEO-LINK-PREVIEW FAIL finding"
    );

    // Project with favicon + Open Graph + Twitter Card
    fs.mkdirSync(path.join(completeSite, "app"), { recursive: true });
    fs.writeFileSync(path.join(completeSite, "app/icon.png"), "PNG", "utf8");
    fs.writeFileSync(
      path.join(completeSite, "app/layout.tsx"),
      `export const metadata = {
        icons: { icon: "/icon.png" },
        openGraph: { title: "Acme", description: "Cloud SaaS", images: [{ url: "https://example.com/og.png" }] },
        twitter: { card: "summary_large_image", title: "Acme", images: ["https://example.com/og.png"] }
      };
      export default function RootLayout({ children }) { return <html><body>{children}</body></html>; }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(completeSite, "app/page.tsx"),
      `export const metadata = { title: "Acme SaaS", description: "Cloud software for teams." };
       export default function Home() { return <main><h1>Acme SaaS</h1><p>Cloud software platform for teams.</p></main>; }`,
      "utf8"
    );

    const discComplete = discoverProject(completeSite);
    assert.equal(discComplete.hasFavicon, true);
    assert.equal(discComplete.linkPreview.hasOpenGraph, true);
    assert.equal(discComplete.linkPreview.hasOgImage, true);
    assert.equal(discComplete.linkPreview.hasTwitterCard, true);

    const runComplete = generateAuditReport(discComplete, { timestamp: "2026-12-14T00-01-02", outputRoot: outRoot });
    const completeReport = JSON.parse(
      fs.readFileSync(path.join(runComplete.reportDir, "website-completeness-report.json"), "utf8")
    );
    assert.ok(
      !completeReport.findings.some((f) => f.id === "SF-AUD-SEO-FAVICON"),
      "Expected no SF-AUD-SEO-FAVICON finding when favicon is present"
    );
    assert.ok(
      !completeReport.findings.some((f) => f.id === "SF-AUD-SEO-LINK-PREVIEW"),
      "Expected no SF-AUD-SEO-LINK-PREVIEW finding when OG + Twitter Card are present"
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("10. Nested legal routes, imported form components, SaaS roles, and traffic-light report sections", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-nested-legal-form-"));
  const siteDir = path.join(tmpDir, "saas-next-app");
  const outRoot = path.join(tmpDir, "out");

  try {
    fs.mkdirSync(path.join(siteDir, "app/legal/privacy"), { recursive: true });
    fs.mkdirSync(path.join(siteDir, "app/legal/terms"), { recursive: true });
    fs.mkdirSync(path.join(siteDir, "app/solutions/agencies"), { recursive: true });
    fs.mkdirSync(path.join(siteDir, "app/integrations"), { recursive: true });
    fs.mkdirSync(path.join(siteDir, "app/contact"), { recursive: true });
    fs.mkdirSync(path.join(siteDir, "components"), { recursive: true });

    fs.writeFileSync(
      path.join(siteDir, "components/ContactForm.tsx"),
      `export function ContactForm() {
        return <form><input required aria-invalid="false" /><p>Thank you, inquiry received.</p></form>;
      }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(siteDir, "app/page.tsx"),
      `export const metadata = { title: "Cloud SaaS", description: "Subscription cloud software platform." };
       export default function Home() { return <main><h1>Cloud SaaS</h1><p>Subscription cloud software for teams.</p></main>; }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(siteDir, "app/legal/privacy/page.tsx"),
      `export const metadata = { title: "Privacy Policy", description: "How we protect data." };
       export default function Privacy() { return <main><h1>Privacy Policy</h1><p>Detailed privacy policy covering user data and cookies.</p></main>; }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(siteDir, "app/legal/terms/page.tsx"),
      `export const metadata = { title: "Terms of Service", description: "Platform terms." };
       export default function Terms() { return <main><h1>Terms of Service</h1><p>Detailed terms of service governing platform usage.</p></main>; }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(siteDir, "app/solutions/agencies/page.tsx"),
      `export const metadata = { title: "For Agencies", description: "Multi-client agency solution." };
       export default function Agencies() { return <main><h1>For Agencies</h1><p>Manage multiple client websites from one workspace.</p></main>; }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(siteDir, "app/integrations/page.tsx"),
      `export const metadata = { title: "Integrations", description: "SDK, CLI, and webhooks." };
       export default function Integrations() { return <main><h1>Integrations</h1><p>Connect Next.js, webhooks, and Stripe billing.</p></main>; }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(siteDir, "app/contact/page.tsx"),
      `import { ContactForm } from "@/components/ContactForm";
       export const metadata = { title: "Contact", description: "Reach our support team." };
       export default function Contact() {
         return <main><h1>Contact</h1><p>Email info@example.com. Hours Monday 9am-5pm. We respond within 1 business day. See privacy policy.</p><ContactForm /></main>;
       }`,
      "utf8"
    );

    const disc = discoverProject(siteDir);
    const privacy = disc.existingPages.find((p) => p.route === "/legal/privacy");
    const terms = disc.existingPages.find((p) => p.route === "/legal/terms");
    const agencies = disc.existingPages.find((p) => p.route === "/solutions/agencies");
    const integrations = disc.existingPages.find((p) => p.route === "/integrations");
    const contact = disc.existingPages.find((p) => p.route === "/contact");

    assert.equal(privacy?.role, "privacy-policy");
    assert.equal(terms?.role, "terms-and-conditions");
    assert.equal(agencies?.role, "individual-service-pages");
    assert.equal(integrations?.role, "integrations");
    assert.equal(contact?.hasForm, true);
    assert.equal(contact?.hasValidation, true);
    assert.equal(contact?.hasConfirmation, true);

    const run = generateAuditReport(disc, { timestamp: "2026-12-14T00-02-01", outputRoot: outRoot });
    const execMd = fs.readFileSync(path.join(run.reportDir, "executive-summary.md"), "utf8");
    assert.ok(execMd.includes("🟢 PASS"), "Expected green PASS dot in executive-summary.md");
    assert.ok(execMd.includes("## Detailed Check-by-Check Status"), "Expected detailed status table");
    assert.ok(execMd.includes("## Action Required"), "Expected Action Required section");
    assert.ok(execMd.includes("## Approval Requirements"), "Expected Approval Requirements section");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("11. sitefabric-gdpr audits trackers, cookie consent, privacy disclosures, and form notices", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-gdpr-test-"));
  const riskySite = path.join(tmpDir, "risky-site");
  const cleanSite = path.join(tmpDir, "clean-site");
  const outRoot = path.join(tmpDir, "out");

  try {
    // Site with ungated Google Analytics and no Privacy Policy
    fs.mkdirSync(path.join(riskySite, "app"), { recursive: true });
    fs.writeFileSync(
      path.join(riskySite, "app/layout.tsx"),
      `export default function Layout({ children }) {
        return <html><head><script src="https://www.googletagmanager.com/gtag/js?id=G-ABC123456"></script></head><body>{children}</body></html>;
      }`,
      "utf8"
    );

    const riskyRes = runGdprAudit(riskySite, { timestamp: "2026-12-14T14-00-01", outputRoot: outRoot, quiet: true });
    assert.ok(riskyRes.detectedTrackers.length >= 1, "Expected GA/GTM tracker to be detected");
    const riskyJson = JSON.parse(fs.readFileSync(path.join(riskyRes.reportDir, "gdpr-report.json"), "utf8"));
    const riskyMd = fs.readFileSync(path.join(riskyRes.reportDir, "gdpr-report.md"), "utf8");
    assert.ok(riskyJson.checks.some((c) => c.id === "SF-GDPR-TRACKER-GATING" && c.status === "FAIL"));
    assert.ok(riskyJson.checks.some((c) => c.id === "SF-GDPR-COOKIE-CONSENT" && c.status === "FAIL"));
    assert.ok(riskyMd.includes("🔴 FAIL") && riskyMd.includes("## Approval Requirements"));

    // Site with Privacy Policy, Data Controller, GDPR rights, cookies disclosure, and form privacy notice
    fs.mkdirSync(path.join(cleanSite, "app/legal/privacy"), { recursive: true });
    fs.mkdirSync(path.join(cleanSite, "app/contact"), { recursive: true });
    fs.writeFileSync(
      path.join(cleanSite, "app/legal/privacy/page.tsx"),
      `export default function Privacy() {
        return <main><h1>Privacy Policy</h1><p>Data Controller: Example LLC (privacy@example.com). Cookies &amp; Session Storage. Your GDPR rights include access, erasure, and data retention details. Protected by TLS encryption.</p></main>;
      }`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(cleanSite, "app/contact/page.tsx"),
      `export default function Contact() {
        return <main><form><input name="email" /><p>See our Privacy Policy.</p></form></main>;
      }`,
      "utf8"
    );

    const cleanRes = runGdprAudit(cleanSite, { timestamp: "2026-12-14T14-00-02", outputRoot: outRoot, quiet: true });
    assert.equal(cleanRes.detectedTrackers.length, 0);
    assert.ok(cleanRes.totalScore >= 90, `Expected clean GDPR score >= 90, got ${cleanRes.totalScore}`);
    assert.ok(fs.existsSync(path.join(cleanRes.reportDir, "gdpr-report.md")));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
