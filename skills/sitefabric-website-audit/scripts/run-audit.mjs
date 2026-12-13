#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { discoverProject } from "./discover-project.mjs";
import { generateAuditReport } from "./generate-report.mjs";
import { compareAudits } from "./compare-audits.mjs";

function parseArgs(argv) {
  const args = {
    project: process.cwd(),
    mode: "full",
    timestamp: undefined,
    outputRoot: undefined,
    compare: false,
    previousDir: undefined,
    currentDir: undefined,
    quiet: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--project" && argv[i + 1]) args.project = argv[++i];
    else if (token === "--mode" && argv[i + 1]) args.mode = argv[++i];
    else if (token === "--timestamp" && argv[i + 1]) args.timestamp = argv[++i];
    else if (token === "--output-root" && argv[i + 1]) args.outputRoot = argv[++i];
    else if (token === "--quiet") args.quiet = true;
    else if (token === "--compare") {
      args.compare = true;
      if (argv[i + 1] && !argv[i + 1].startsWith("--")) args.previousDir = argv[++i];
      if (argv[i + 1] && !argv[i + 1].startsWith("--")) args.currentDir = argv[++i];
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.compare) {
    let prev = args.previousDir;
    let curr = args.currentDir;
    if (!prev || !curr) {
      const base = path.join(path.resolve(args.project), "reports", "website-completeness");
      if (!fs.existsSync(base)) {
        throw new Error(`No previous audits found under ${base}`);
      }
      const dirs = fs
        .readdirSync(base, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort();
      if (dirs.length < 2) {
        throw new Error(`Need at least 2 audit directories in ${base} to compare (found ${dirs.length})`);
      }
      prev = path.join(base, dirs[dirs.length - 2]);
      curr = path.join(base, dirs[dirs.length - 1]);
    }
    const diff = compareAudits(prev, curr);
    console.log(JSON.stringify(diff, null, 2));
    return;
  }

  const logProgress = (step, total, label, detail) => {
    if (args.quiet) return;
    const suffix = detail ? ` (${detail})` : "";
    process.stderr.write(`[${step}/${total}] ${label}${suffix}\n`);
  };

  const discovery = discoverProject(args.project, { onProgress: logProgress });
  logProgress(6, 6, "Score audit & generate 14 report files", `mode=${args.mode}`);
  const result = generateAuditReport(discovery, {
    mode: args.mode,
    timestamp: args.timestamp,
    outputRoot: args.outputRoot
  });

  console.log(
    JSON.stringify(
      {
        auditId: result.auditId,
        reportDir: result.reportDir,
        categoryId: discovery.businessProfile.categoryId,
        totalScore: result.scoreBreakdown.totalScore,
        maxPossibleScore: result.scoreBreakdown.maxPossibleScore,
        verificationCoverage: result.scoreBreakdown.verificationCoverage.percentage,
        criticalIssues: result.scoreBreakdown.criticalIssues.length,
        filesGenerated: result.files.length
      },
      null,
      2
    )
  );
}

main();
