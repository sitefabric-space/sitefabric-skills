#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const res = spawnSync(
  process.execPath,
  ["--test", path.join(REPO_ROOT, "tests/integration/audit-pipeline.test.mjs")],
  { stdio: "inherit", cwd: REPO_ROOT }
);

process.exit(res.status ?? 1);
