export function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function appUrl() {
  return process.env.APP_URL || "https://calendar.rongrise.com";
}

export function googleOAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI);
}

export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD);
}

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function tokenEncryptionConfigured() {
  return Boolean(process.env.TOKEN_ENCRYPTION_KEY);
}
