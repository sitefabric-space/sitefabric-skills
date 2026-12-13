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
});

test("2. JSON files, 40-category registry, and JSON Schema validation", () => {
  const res = validateRepoSchemas();
  assert.equal(res.ok, true, `Schema validation errors: ${res.errors.join("; ")}`);
  assert.ok(res.categoryCount >= 40, `Expected >=40 categories, got ${res.categoryCount}`);

  const catalog = buildCatalog();
  assert.equal(catalog.skills.length, 2);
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
