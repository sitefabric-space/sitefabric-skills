#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "./validate-skills.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const SKILLS_DIR = path.join(REPO_ROOT, "skills");
const CATALOG_PATH = path.join(REPO_ROOT, "catalog.json");

function listSubfiles(dir, relBase) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listSubfiles(full, relBase));
    } else if (entry.isFile()) {
      results.push(path.relative(relBase, full).replace(/\\/g, "/"));
    }
  }
  return results.sort();
}

export function buildCatalog() {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"));
  const skillDirs = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const skills = skillDirs.map((dirName) => {
    const skillDir = path.join(SKILLS_DIR, dirName);
    const content = fs.readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
    const fm = parseFrontmatter(content);
    return {
      name: fm.name,
      invocation: `/${fm.name}`,
      description: fm.description,
      path: `skills/${dirName}`,
      entry: `skills/${dirName}/SKILL.md`,
      installCommand: `npx skills add sitefabric-space/sitefabric-skills --skill ${fm.name}`,
      executionModes: ["standalone", "mcp-optional", "cli-optional"],
      files: listSubfiles(skillDir, skillDir)
    };
  });

  return {
    schemaVersion: "1.0.0",
    repository: "sitefabric-space/sitefabric-skills",
    version: pkg.version,
    installAllCommand: "npx skills add sitefabric-space/sitefabric-skills",
    installAntigravityGlobalCommand:
      "npx skills add sitefabric-space/sitefabric-skills --skill '*' -a antigravity -g -y",
    skills
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes("--check");
  const expected = JSON.stringify(buildCatalog(), null, 2) + "\n";

  if (checkOnly) {
    if (!fs.existsSync(CATALOG_PATH)) {
      console.error("catalog.json does not exist. Run `npm run catalog`.");
      process.exit(1);
    }
    const current = fs.readFileSync(CATALOG_PATH, "utf8");
    if (current !== expected) {
      console.error("catalog.json is out of date. Run `npm run catalog` to regenerate.");
      process.exit(1);
    }
    console.log("catalog.json is up to date.");
  } else {
    fs.writeFileSync(CATALOG_PATH, expected, "utf8");
    console.log(`Generated catalog.json with ${JSON.parse(expected).skills.length} skill(s).`);
  }
}
