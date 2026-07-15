import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const outputPath = resolve(process.cwd(), process.argv[2] || ".env");
const templatePath = resolve(process.cwd(), "deploy/env.production.example");

function secret(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

function setValue(text, key, value) {
  const escaped = value.includes(" ") || value.includes("<") || value.includes(">") ? `"${value}"` : value;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(text)) return text.replace(pattern, `${key}=${escaped}`);
  return `${text.replace(/\s*$/, "")}\n${key}=${escaped}\n`;
}

if (existsSync(outputPath) && !process.argv.includes("--force")) {
  console.error(`${outputPath} already exists. Use --force to overwrite.`);
  process.exit(1);
}

let env = readFileSync(templatePath, "utf8");
const postgresPassword = secret(32);
const adminPassword = secret(24);
const cronSecret = secret(32);
const tokenEncryptionKey = secret(32);

env = setValue(env, "ADMIN_PASSWORD", adminPassword);
env = setValue(env, "CRON_SECRET", cronSecret);
env = setValue(env, "POSTGRES_PASSWORD", postgresPassword);
env = setValue(env, "DATABASE_URL", `postgresql://calendar:${postgresPassword}@calendar-postgres:5432/calendar_control`);
env = setValue(env, "TOKEN_ENCRYPTION_KEY", tokenEncryptionKey);
env = setValue(env, "SMTP_FROM", "Calendar Control Center <your-gmail@gmail.com>");

writeFileSync(outputPath, env, { encoding: "utf8", mode: 0o600 });

console.log(`Created ${outputPath}`);
console.log("Generated ADMIN_PASSWORD, CRON_SECRET, POSTGRES_PASSWORD, DATABASE_URL, and TOKEN_ENCRYPTION_KEY.");
console.log("Next: fill GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SMTP_USER, SMTP_APP_PASSWORD, and SMTP_FROM.");
