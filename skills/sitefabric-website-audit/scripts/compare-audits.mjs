import fs from "node:fs";
import path from "node:path";

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Compare two completed audit report directories.
 */
export function compareAudits(previousDir, currentDir) {
  const prevReport = readJson(path.join(previousDir, "website-completeness-report.json"));
  const currReport = readJson(path.join(currentDir, "website-completeness-report.json"));
  const prevPages = readJson(path.join(previousDir, "existing-pages.json"));
  const currPages = readJson(path.join(currentDir, "existing-pages.json"));

  const prevFindingIds = new Set((prevReport.findings ?? []).map((f) => f.id));
  const currFindingIds = new Set((currReport.findings ?? []).map((f) => f.id));

  const resolvedFindings = (prevReport.findings ?? [])
    .filter((f) => !currFindingIds.has(f.id))
    .map((f) => ({ id: f.id, title: f.title, severity: f.severity }));

  const newFindings = (currReport.findings ?? [])
    .filter((f) => !prevFindingIds.has(f.id))
    .map((f) => ({ id: f.id, title: f.title, severity: f.severity }));

  const persistingFindings = (currReport.findings ?? [])
    .filter((f) => prevFindingIds.has(f.id))
    .map((f) => ({ id: f.id, title: f.title, severity: f.severity }));

  const prevRouteSet = new Set((prevPages.pages ?? []).map((p) => p.route));
  const currRouteSet = new Set((currPages.pages ?? []).map((p) => p.route));

  const addedPages = [...currRouteSet].filter((r) => !prevRouteSet.has(r));
  const removedPages = [...prevRouteSet].filter((r) => !currRouteSet.has(r));

  const scoreDelta = round2(
    (currReport.scoreBreakdown?.totalScore ?? 0) - (prevReport.scoreBreakdown?.totalScore ?? 0)
  );
  const verificationCoverageDelta = round2(
    (currReport.scoreBreakdown?.verificationCoverage?.percentage ?? 0) -
      (prevReport.scoreBreakdown?.verificationCoverage?.percentage ?? 0)
  );

  return {
    schemaVersion: "1.0.0",
    previousAuditId: prevReport.auditId,
    currentAuditId: currReport.auditId,
    previousScore: prevReport.scoreBreakdown?.totalScore ?? 0,
    currentScore: currReport.scoreBreakdown?.totalScore ?? 0,
    scoreDelta,
    verificationCoverageDelta,
    addedPages,
    removedPages,
    resolvedFindings,
    newFindings,
    persistingFindingsCount: persistingFindings.length
  };
}
