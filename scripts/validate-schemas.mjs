#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

/**
 * Lightweight, zero-dependency JSON Schema validator supporting the subset
 * used across SiteFabric schemas (type, required, properties, items, minItems,
 * minimum, maximum, minLength, pattern, enum).
 */
export function validateAgainstSchema(data, schema, loc = "$") {
  const errors = [];

  if (schema.type) {
    const actualType = Array.isArray(data)
      ? "array"
      : data === null
        ? "null"
        : typeof data;
    if (schema.type === "integer") {
      if (typeof data !== "number" || !Number.isInteger(data)) {
        errors.push(`${loc}: expected integer, got ${actualType}`);
        return errors;
      }
    } else if (actualType !== schema.type) {
      errors.push(`${loc}: expected ${schema.type}, got ${actualType}`);
      return errors;
    }
  }

  if (schema.enum && !schema.enum.includes(data)) {
    errors.push(`${loc}: value '${data}' not in enum [${schema.enum.join(", ")}]`);
  }

  if (typeof data === "string") {
    if (schema.minLength !== undefined && data.length < schema.minLength) {
      errors.push(`${loc}: length ${data.length} < minLength ${schema.minLength}`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(data)) {
      errors.push(`${loc}: '${data}' does not match pattern ${schema.pattern}`);
    }
  }

  if (typeof data === "number") {
    if (schema.minimum !== undefined && data < schema.minimum) {
      errors.push(`${loc}: ${data} < minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && data > schema.maximum) {
      errors.push(`${loc}: ${data} > maximum ${schema.maximum}`);
    }
  }

  if (Array.isArray(data)) {
    if (schema.minItems !== undefined && data.length < schema.minItems) {
      errors.push(`${loc}: array length ${data.length} < minItems ${schema.minItems}`);
    }
    if (schema.items) {
      data.forEach((item, idx) => {
        errors.push(...validateAgainstSchema(item, schema.items, `${loc}[${idx}]`));
      });
    }
  }

  if (data && typeof data === "object" && !Array.isArray(data)) {
    if (Array.isArray(schema.required)) {
      for (const reqKey of schema.required) {
        if (!(reqKey in data)) {
          errors.push(`${loc}: missing required property '${reqKey}'`);
        }
      }
    }
    if (schema.properties) {
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        if (key in data) {
          errors.push(...validateAgainstSchema(data[key], propSchema, `${loc}.${key}`));
        }
      }
    }
    if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
      for (const [key, val] of Object.entries(data)) {
        if (!schema.properties || !(key in schema.properties)) {
          errors.push(...validateAgainstSchema(val, schema.additionalProperties, `${loc}.${key}`));
        }
      }
    }
  }

  return errors;
}

function collectJsonFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "reports"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectJsonFiles(full, out);
    else if (entry.isFile() && entry.name.endsWith(".json")) out.push(full);
  }
  return out;
}

export function validateRepoSchemas() {
  const errors = [];
  const jsonFiles = collectJsonFiles(REPO_ROOT);

  for (const file of jsonFiles) {
    try {
      JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      errors.push(`Invalid JSON in ${path.relative(REPO_ROOT, file)}: ${err.message}`);
    }
  }

  const auditRoot = path.join(REPO_ROOT, "skills/sitefabric-website-audit");
  const registrySchema = JSON.parse(
    fs.readFileSync(path.join(auditRoot, "schemas/business-categories.schema.json"), "utf8")
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(auditRoot, "registries/business-categories.json"), "utf8")
  );
  errors.push(
    ...validateAgainstSchema(registry, registrySchema, "business-categories.json")
  );

  // Verify unique category IDs & distinctness
  const ids = new Set();
  for (const cat of registry.categories ?? []) {
    if (ids.has(cat.id)) errors.push(`Duplicate business category id: ${cat.id}`);
    ids.add(cat.id);
  }
  if (ids.size < 40) {
    errors.push(`Expected at least 40 unique business categories, found ${ids.size}`);
  }

  // Validate sample score breakdown against schema
  const scoreSchema = JSON.parse(
    fs.readFileSync(path.join(auditRoot, "schemas/score-breakdown.schema.json"), "utf8")
  );
  const sampleScore = JSON.parse(
    fs.readFileSync(path.join(auditRoot, "examples/sample-score-breakdown.json"), "utf8")
  );
  errors.push(
    ...validateAgainstSchema(sampleScore, scoreSchema, "sample-score-breakdown.json")
  );

  return { ok: errors.length === 0, errors, jsonFileCount: jsonFiles.length, categoryCount: ids.size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = validateRepoSchemas();
  if (!result.ok) {
    console.error("Schema validation failed:");
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(
    `Validated ${result.jsonFileCount} JSON file(s) and ${result.categoryCount} business categories successfully.`
  );
}
