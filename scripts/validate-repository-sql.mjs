import { readFileSync } from "node:fs";

const source = readFileSync("lib/repository.ts", "utf8");
const checks = [
  {
    label: "conflict upsert handles duplicate conflict ids",
    pattern: /INSERT INTO conflicts[\s\S]*ON CONFLICT \(id\)[\s\S]*DO UPDATE SET/
  },
  {
    label: "conflict upsert preserves acknowledged or resolved status",
    pattern: /WHEN conflicts\.status IN \('acknowledged', 'ignored', 'resolved'\) THEN conflicts\.status/
  }
];

const failures = checks.filter((check) => !check.pattern.test(source));

if (failures.length > 0) {
  console.error("Repository SQL validation failed:");
  for (const failure of failures) console.error(`- ${failure.label}`);
  process.exit(1);
}

console.log("Repository SQL validation passed.");
