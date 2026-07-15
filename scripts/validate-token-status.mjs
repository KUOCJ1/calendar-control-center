import { readFileSync } from "node:fs";

const schema = readFileSync("database/schema.sql", "utf8");
const seed = readFileSync("database/seed.sql", "utf8");
const types = readFileSync("lib/types.ts", "utf8");

const requiredStatuses = ["pending", "authorized", "missing_refresh_token", "revoked", "error"];
const errors = [];

for (const status of requiredStatuses) {
  if (!types.includes(`"${status}"`)) errors.push(`GoogleAccountStatus type is missing ${status}`);
}

if (!schema.includes("DEFAULT 'pending'")) {
  errors.push("google_accounts.token_status should default to pending");
}

if (!seed.includes("'pending'")) {
  errors.push("seed google_accounts should start as pending");
}

if (errors.length > 0) {
  console.error("Token status validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Token status validation passed.");
