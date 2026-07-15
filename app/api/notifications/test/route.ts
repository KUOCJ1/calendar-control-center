import { NextResponse } from "next/server";
import { detectConflicts } from "@/lib/conflicts";
import { events } from "@/lib/seed";
import { buildDailyDigest } from "@/lib/notifications";
import { sendMail } from "@/lib/mailer";
import { smtpConfigured } from "@/lib/env";

export async function POST() {
  const smtpReady = smtpConfigured();
  const digest = buildDailyDigest(events, detectConflicts(events));

  if (!smtpReady) {
    return NextResponse.json({
      ok: true,
      mode: "preview-only",
      smtpReady,
      preview: digest,
      requiredEnv: ["SMTP_HOST", "SMTP_USER", "SMTP_APP_PASSWORD", "SMTP_FROM"]
    });
  }

  const info = await sendMail({
    to: [process.env.SMTP_USER as string],
    subject: `[測試] ${digest.subject}`,
    text: digest.body
  });

  return NextResponse.json({
    ok: true,
    mode: "sent",
    smtpReady,
    messageId: info.messageId,
    preview: digest
  });
}
