import { NextResponse } from "next/server";
import { databaseConfigured } from "@/lib/env";
import { sendOrPreview } from "@/lib/job-mail";
import { buildMeetingReminder } from "@/lib/notifications";
import { getStoredEvents } from "@/lib/repository";
import { events } from "@/lib/seed";

export async function POST() {
  const sourceEvents = databaseConfigured() ? await getStoredEvents() : events;
  const now = new Date();
  const horizon = new Date(now.getTime() + Number(process.env.MEETING_REMINDER_MINUTES || 30) * 60_000);
  const dueEvents = sourceEvents.filter((event) => {
    const startsAt = new Date(event.startsAt);
    return startsAt >= now && startsAt <= horizon;
  });

  if (dueEvents.length === 0) {
    return NextResponse.json({
      ok: true,
      mode: "skipped",
      reason: "No meetings due for reminders"
    });
  }

  const results = [];
  for (const event of dueEvents) {
    const recipients = event.attendees.length ? event.attendees : [event.ownerEmail];
    results.push(
      await sendOrPreview({
        recipients,
        message: buildMeetingReminder(event),
        metadata: { eventId: event.id }
      })
    );
  }

  return NextResponse.json({
    ok: results.every((result) => result.ok),
    mode: "processed",
    events: dueEvents.length,
    results
  });
}
