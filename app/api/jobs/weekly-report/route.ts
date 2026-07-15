import { NextResponse } from "next/server";
import { detectConflicts } from "@/lib/conflicts";
import { databaseConfigured } from "@/lib/env";
import { sendOrPreview } from "@/lib/job-mail";
import { buildWeeklyReport } from "@/lib/notifications";
import { getAdminRecipientEmails, getOpenConflicts, getStoredEvents } from "@/lib/repository";
import { events } from "@/lib/seed";
import { runCalendarSync } from "@/lib/sync";

export async function POST() {
  const syncResult = await runCalendarSync();
  const sourceEvents = databaseConfigured() ? await getStoredEvents() : events;
  const sourceConflicts = databaseConfigured() ? await getOpenConflicts() : detectConflicts(events);
  const recipients = databaseConfigured() ? await getAdminRecipientEmails() : ["preview@rongrise.com"];
  const message = buildWeeklyReport(sourceEvents, sourceConflicts);
  const result = await sendOrPreview({
    recipients: recipients.length ? recipients : ["preview@rongrise.com"],
    message,
    metadata: { sync: syncResult }
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
