import { NextResponse } from "next/server";
import {
  appUrl,
  databaseConfigured,
  googleOAuthConfigured,
  smtpConfigured,
  tokenEncryptionConfigured
} from "@/lib/env";
import { getReadinessSummary } from "@/lib/readiness";

export function GET() {
  return NextResponse.json({
    ok: true,
    app: "calendar-control-center",
    domain: appUrl(),
    calendarMode: "google-calendar-readonly-v1",
    readiness: {
      googleOAuth: googleOAuthConfigured(),
      tokenEncryption: tokenEncryptionConfigured(),
      smtp: smtpConfigured(),
      database: databaseConfigured(),
      redis: Boolean(process.env.REDIS_URL)
    },
    summary: getReadinessSummary()
  });
}
