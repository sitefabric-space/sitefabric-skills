#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const SKILLS_DIR = path.join(REPO_ROOT, "skills");

export function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const raw = match[1];
  const data = {};
  const lines = raw.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2].trim();
    if (val === ">-" || val === ">" || val === "|-" || val === "|") {
      const block = [];
      while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) {
        block.push(lines[++i].trim());
      }
      val = block.join(" ").trim();
    } else {
      val = val.replace(/^["']|["']$/g, "");
    }
    data[key] = val;
  }
  return data;
}

export function extractRelativeLinks(markdown) {
  const links = [];
  const regex = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = regex.exec(markdown)) !== null) {
    const target = match[1].split("#")[0].trim();
    if (!target || /^(https?:|mailto:|tel:)/i.test(target)) continue;
    links.push(target);
  }
  return links;
}

export function validateAllSkills(skillsDir = SKILLS_DIR) {
  const errors = [];
  const validated = [];

  if (!fs.existsSync(skillsDir)) {
    return { ok: false, errors: [`Missing skills directory: ${skillsDir}`], validated };
  }

  const dirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  if (dirs.length === 0) {
    errors.push("No skill directories found under skills/");
  }

  for (const dirName of dirs) {
    const skillDir = path.join(skillsDir, dirName);
    const skillFile = path.join(skillDir, "SKILL.md");

    if (!fs.existsSync(skillFile)) {
      errors.push(`Missing SKILL.md in skills/${dirName}`);
      continue;
    }

    const content = fs.readFileSync(skillFile, "utf8");
    const fm = parseFrontmatter(content);
    if (!fm) {
      errors.push(`skills/${dirName}/SKILL.md is missing valid YAML frontmatter`);
      continue;
    }

    if (!fm.name) {
      errors.push(`skills/${dirName}/SKILL.md is missing frontmatter 'name'`);
    } else {
      if (fm.name !== dirName) {
        errors.push(`skills/${dirName}/SKILL.md frontmatter name '${fm.name}' does not match directory '${dirName}'`);
      }
      if (fm.name.length > 64) {
        errors.push(`skills/${dirName}/SKILL.md name exceeds 64 characters`);
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fm.name)) {
        errors.push(`skills/${dirName}/SKILL.md name '${fm.name}' must be lowercase kebab-case`);
      }
      if (fm.name !== "sitefabric" && !fm.name.startsWith("sitefabric-")) {
        errors.push(`skills/${dirName}/SKILL.md name '${fm.name}' must be 'sitefabric' or prefixed with 'sitefabric-'`);
      }
    }

    if (!fm.description || fm.description.length < 20) {
      errors.push(`skills/${dirName}/SKILL.md frontmatter 'description' is missing or too short`);
    } else if (fm.description.length > 1024) {
      errors.push(`skills/${dirName}/SKILL.md frontmatter 'description' exceeds 1024 characters`);
    }

    // Validate relative links and enforce self-containment
    const links = extractRelativeLinks(content);
    for (const rel of links) {
      const resolved = path.resolve(skillDir, rel);
      const insideSkill = resolved.startsWith(skillDir + path.sep) || resolved === skillDir;
      if (!insideSkill) {
        errors.push(`skills/${dirName}/SKILL.md link '${rel}' escapes the skill directory (breaks self-containment)`);
      } else if (!fs.existsSync(resolved)) {
        errors.push(`skills/${dirName}/SKILL.md broken relative link: '${rel}'`);
      }
    }

    validated.push({ name: fm.name, description: fm.description, path: `skills/${dirName}` });
  }

  return { ok: errors.length === 0, errors, validated };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = validateAllSkills();
  if (!result.ok) {
    console.error("Skill validation failed:");
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(`Validated ${result.validated.length} skill(s): ${result.validated.map((s) => s.name).join(", ")}`);
}
