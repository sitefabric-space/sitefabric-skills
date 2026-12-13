/**
 * Deterministic Website Completeness Scoring Engine.
 * Zero external runtime dependencies — pure Node.js ESM.
 */

export const SCORE_CATEGORIES = [
  { id: "essential_pages", label: "Essential page availability", weight: 20 },
  { id: "business_specific_pages", label: "Business-specific page coverage", weight: 15 },
  { id: "content_depth", label: "Content depth and relevance", weight: 15 },
  { id: "page_completeness", label: "Individual page completeness", weight: 10 },
  { id: "contact_info", label: "Contact and business information", weight: 10 },
  { id: "seo_readiness", label: "SEO readiness", weight: 10 },
  { id: "conversion_readiness", label: "Conversion readiness", weight: 10 },
  { id: "trust_policy", label: "Trust and policy information", weight: 5 },
  { id: "navigation_linking", label: "Navigation and internal linking", weight: 5 }
];

export const VALID_STATUSES = new Set([
  "PASS",
  "PARTIAL",
  "FAIL",
  "NOT_APPLICABLE",
  "UNVERIFIED"
]);

const STATUS_MULTIPLIER = {
  PASS: 1,
  PARTIAL: 0.5,
  FAIL: 0,
  UNVERIFIED: 0
};

function round2(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Compute deterministic audit scores from an array of check objects.
 * Each check: { id, category, status, severity?, title?, critical? }
 */
export function calculateScore(checks = []) {
  if (!Array.isArray(checks)) {
    throw new TypeError("checks must be an array");
  }

  const counts = {
    PASS: 0,
    PARTIAL: 0,
    FAIL: 0,
    NOT_APPLICABLE: 0,
    UNVERIFIED: 0
  };

  const byCategory = new Map();
  for (const cat of SCORE_CATEGORIES) {
    byCategory.set(cat.id, []);
  }

  const criticalIssues = [];

  for (const check of checks) {
    if (!check || !VALID_STATUSES.has(check.status)) {
      throw new Error(`Invalid check status: ${check?.status} (id=${check?.id ?? "unknown"})`);
    }
    if (!byCategory.has(check.category)) {
      throw new Error(`Unknown score category: ${check.category} (id=${check.id ?? "unknown"})`);
    }

    counts[check.status] += 1;
    byCategory.get(check.category).push(check);

    if ((check.severity === "critical" || check.critical === true) && check.status === "FAIL") {
      criticalIssues.push({
        id: check.id,
        title: check.title ?? check.id,
        category: check.category,
        severity: "critical"
      });
    }
  }

  let totalScore = 0;
  let maxPossibleScore = 0;
  let totalApplicable = 0;
  let totalVerified = 0;
  let totalUnverified = 0;

  const categories = SCORE_CATEGORIES.map((cat) => {
    const catChecks = byCategory.get(cat.id);
    const applicable = catChecks.filter((c) => c.status !== "NOT_APPLICABLE");
    const verified = applicable.filter((c) => c.status !== "UNVERIFIED");
    const unverified = applicable.filter((c) => c.status === "UNVERIFIED");

    totalApplicable += applicable.length;
    totalVerified += verified.length;
    totalUnverified += unverified.length;

    if (applicable.length === 0) {
      return {
        id: cat.id,
        label: cat.label,
        weight: cat.weight,
        earnedPoints: 0,
        applicableChecks: 0,
        verifiedChecks: 0
      };
    }

    maxPossibleScore += cat.weight;

    // Never award points for UNVERIFIED checks; they remain in the applicable denominator.
    const earnedRatio =
      applicable.reduce((sum, c) => sum + (STATUS_MULTIPLIER[c.status] ?? 0), 0) /
      applicable.length;
    const earnedPoints = round2(earnedRatio * cat.weight);
    totalScore += earnedPoints;

    return {
      id: cat.id,
      label: cat.label,
      weight: cat.weight,
      earnedPoints,
      applicableChecks: applicable.length,
      verifiedChecks: verified.length
    };
  });

  const verificationPercentage =
    totalApplicable === 0 ? 0 : round2((totalVerified / totalApplicable) * 100);

  return {
    schemaVersion: "1.0.0",
    totalScore: round2(totalScore),
    maxPossibleScore: round2(maxPossibleScore),
    verificationCoverage: {
      verifiedChecks: totalVerified,
      applicableChecks: totalApplicable,
      unverifiedChecks: totalUnverified,
      percentage: verificationPercentage
    },
    counts,
    categories,
    criticalIssues
  };
}
