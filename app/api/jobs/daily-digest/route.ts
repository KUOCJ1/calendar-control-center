import { NextResponse } from "next/server";
import { detectConflicts } from "@/lib/conflicts";
import { databaseConfigured } from "@/lib/env";
import { sendOrPreview } from "@/lib/job-mail";
import { buildDailyDigest } from "@/lib/notifications";
import {
  getActiveRecipientEmails,
  getOpenConflicts,
  getStoredEvents
} from "@/lib/repository";
import { events } from "@/lib/seed";
import { runCalendarSync } from "@/lib/sync";

export async function POST() {
  const syncResult = await runCalendarSync();

  const sourceEvents = databaseConfigured() ? await getStoredEvents() : events;
  const sourceConflicts = databaseConfigured() ? await getOpenConflicts() : detectConflicts(events);
  const recipients = databaseConfigured() ? await getActiveRecipientEmails() : ["preview@rongrise.com"];
  const digest = buildDailyDigest(sourceEvents, sourceConflicts);

  const result = await sendOrPreview({
    recipients,
    message: digest,
    metadata: { sync: syncResult }
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
