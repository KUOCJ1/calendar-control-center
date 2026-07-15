import { NextResponse } from "next/server";
import { detectConflicts } from "@/lib/conflicts";
import { databaseConfigured } from "@/lib/env";
import { sendOrPreview } from "@/lib/job-mail";
import { buildConflictAlert } from "@/lib/notifications";
import { getActiveRecipientEmails, getOpenConflicts } from "@/lib/repository";
import { events } from "@/lib/seed";
import { runCalendarSync } from "@/lib/sync";

export async function POST() {
  const syncResult = await runCalendarSync();
  const conflicts = databaseConfigured() ? await getOpenConflicts() : detectConflicts(events);

  if (conflicts.length === 0) {
    return NextResponse.json({
      ok: true,
      mode: "skipped",
      reason: "No open conflicts",
      metadata: { sync: syncResult }
    });
  }

  const affectedEmails = conflicts.flatMap((conflict) => conflict.affectedEmails);
  const fallbackRecipients = databaseConfigured() ? await getActiveRecipientEmails() : ["preview@rongrise.com"];
  const recipients = affectedEmails.length ? affectedEmails : fallbackRecipients;
  const message = buildConflictAlert(conflicts);
  const result = await sendOrPreview({
    recipients,
    message,
    metadata: {
      sync: syncResult,
      conflicts: conflicts.length
    }
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
