import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), process.argv[2] || ".env");

const required = [
  "APP_URL",
  "ADMIN_USER",
  "ADMIN_PASSWORD",
  "CRON_SECRET",
  "DATABASE_URL",
  "REDIS_URL",
  "POSTGRES_DB",
  "POSTGRES_USER",
  "POSTGRES_PASSWORD",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
  "TOKEN_ENCRYPTION_KEY",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_APP_PASSWORD",
  "SMTP_FROM"
];

const placeholders = [
  "replace-with",
  "<POSTGRES_PASSWORD>",
  "<ADMIN_PASSWORD>",
  "your-gmail@gmail.com",
  "calendar_dev_password"
];

function parseEnv(text) {
  const values = new Map();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const separator = line.indexOf("=");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values.set(key, value);
  }

  return values;
}

function pushIf(list, condition, message) {
  if (condition) list.push(message);
}

if (!existsSync(envPath)) {
  console.error(`Missing env file: ${envPath}`);
  process.exit(1);
}

const env = parseEnv(readFileSync(envPath, "utf8"));
const errors = [];
const warnings = [];

for (const key of required) {
  pushIf(errors, !env.get(key), `${key} is required`);
}

for (const [key, value] of env.entries()) {
  const lower = value.toLowerCase();
  pushIf(errors, placeholders.some((placeholder) => lower.includes(placeholder.toLowerCase())), `${key} still contains a placeholder value`);
}

pushIf(errors, env.get("APP_URL") !== "https://calendar.rongrise.com", "APP_URL must be https://calendar.rongrise.com");
pushIf(errors, env.get("GOOGLE_REDIRECT_URI") !== "https://calendar.rongrise.com/api/google/oauth/callback", "GOOGLE_REDIRECT_URI must match the production OAuth callback URL");
pushIf(errors, (env.get("ADMIN_PASSWORD") || "").length < 16, "ADMIN_PASSWORD should be at least 16 characters");
pushIf(errors, (env.get("CRON_SECRET") || "").length < 24, "CRON_SECRET should be at least 24 characters");
pushIf(errors, (env.get("POSTGRES_PASSWORD") || "").length < 16, "POSTGRES_PASSWORD should be at least 16 characters");
pushIf(errors, (env.get("TOKEN_ENCRYPTION_KEY") || "").length < 32, "TOKEN_ENCRYPTION_KEY should be at least 32 characters");
pushIf(errors, !/^postgresql:\/\/calendar:.+@calendar-postgres:5432\/calendar_control$/.test(env.get("DATABASE_URL") || ""), "DATABASE_URL should point to calendar-postgres inside docker compose");
pushIf(errors, env.get("SMTP_HOST") !== "smtp.gmail.com", "SMTP_HOST should be smtp.gmail.com for Gmail SMTP");
pushIf(errors, env.get("SMTP_PORT") !== "587", "SMTP_PORT should be 587 for Gmail SMTP");
pushIf(errors, env.get("SMTP_SECURE") && env.get("SMTP_SECURE") !== "false", "SMTP_SECURE should be false when SMTP_PORT is 587");
pushIf(warnings, !env.get("GOOGLE_SCOPES")?.includes("https://www.googleapis.com/auth/calendar.readonly"), "GOOGLE_SCOPES does not include calendar.readonly");

if (errors.length > 0) {
  console.error("Preflight failed:");
  for (const error of errors) console.error(`- ${error}`);
  if (warnings.length > 0) {
    console.error("Warnings:");
    for (const warning of warnings) console.error(`- ${warning}`);
  }
  process.exit(1);
}

console.log("Preflight passed.");
if (warnings.length > 0) {
  console.log("Warnings:");
  for (const warning of warnings) console.log(`- ${warning}`);
}
