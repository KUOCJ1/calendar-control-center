import {
  appUrl,
  databaseConfigured,
  googleOAuthConfigured,
  smtpConfigured,
  tokenEncryptionConfigured
} from "./env";

export type ReadinessItem = {
  key: string;
  label: string;
  ready: boolean;
  detail: string;
};

export function getReadinessItems(): ReadinessItem[] {
  return [
    {
      key: "admin",
      label: "內部登入保護",
      ready: Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASSWORD),
      detail: "設定 ADMIN_USER / ADMIN_PASSWORD 後，公開頁面與 API 會要求 Basic Auth。"
    },
    {
      key: "cron",
      label: "排程呼叫密鑰",
      ready: Boolean(process.env.CRON_SECRET),
      detail: "設定 CRON_SECRET 後，VPS cron 可用 x-cron-secret 呼叫 /api/jobs/*。"
    },
    {
      key: "google",
      label: "Google OAuth",
      ready: googleOAuthConfigured(),
      detail: "需要 GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、GOOGLE_REDIRECT_URI。"
    },
    {
      key: "token",
      label: "Refresh token 加密",
      ready: tokenEncryptionConfigured(),
      detail: "需要 TOKEN_ENCRYPTION_KEY 才能安全保存 Google refresh token。"
    },
    {
      key: "database",
      label: "PostgreSQL",
      ready: databaseConfigured(),
      detail: "需要 DATABASE_URL，正式部署會由 docker compose 啟動 Postgres。"
    },
    {
      key: "redis",
      label: "Redis",
      ready: Boolean(process.env.REDIS_URL),
      detail: "需要 REDIS_URL，保留給背景任務與後續 queue 使用。"
    },
    {
      key: "smtp",
      label: "Gmail SMTP",
      ready: smtpConfigured(),
      detail: "需要 SMTP_USER 與 SMTP_APP_PASSWORD，請使用 Gmail App Password。"
    },
    {
      key: "domain",
      label: "正式網域",
      ready: appUrl().startsWith("https://calendar.rongrise.com"),
      detail: "APP_URL 應設定為 https://calendar.rongrise.com。"
    }
  ];
}

export function getReadinessSummary() {
  const items = getReadinessItems();
  const ready = items.filter((item) => item.ready).length;
  return {
    ready,
    total: items.length,
    complete: ready === items.length,
    items
  };
}
