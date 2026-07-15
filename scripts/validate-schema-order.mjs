import { readFileSync } from "node:fs";

const schemaPath = process.argv[2] || "database/schema.sql";
const schema = readFileSync(schemaPath, "utf8");
const statements = schema
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

const createdTables = new Set();
const errors = [];

for (const statement of statements) {
  const normalized = statement.replace(/\s+/g, " ");
  const tableMatch = normalized.match(/^CREATE TABLE IF NOT EXISTS ([a-zA-Z_][a-zA-Z0-9_]*) /i);
  if (tableMatch) {
    createdTables.add(tableMatch[1]);
    continue;
  }

  const indexMatch = normalized.match(/^CREATE (?:UNIQUE )?INDEX IF NOT EXISTS [a-zA-Z_][a-zA-Z0-9_]* ON ([a-zA-Z_][a-zA-Z0-9_]*)\(/i);
  if (indexMatch && !createdTables.has(indexMatch[1])) {
    errors.push(`Index is created before table exists: ${indexMatch[1]}`);
  }
}

if (errors.length > 0) {
  console.error("Schema order validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Schema order validation passed.");
