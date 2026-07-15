import type { CalendarEvent, Conflict } from "./types";

const MIN_BUFFER_MINUTES = Number(process.env.MIN_BUFFER_MINUTES || 30);

function minutesBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60_000);
}

function overlaps(a: CalendarEvent, b: CalendarEvent) {
  return new Date(a.startsAt) < new Date(b.endsAt) && new Date(b.startsAt) < new Date(a.endsAt);
}

function sharedPeople(a: CalendarEvent, b: CalendarEvent) {
  return [...new Set([...a.attendees, a.ownerEmail].filter((email) => [b.ownerEmail, ...b.attendees].includes(email)))];
}

function sameTitle(a: CalendarEvent, b: CalendarEvent) {
  return a.title.trim().toLowerCase() === b.title.trim().toLowerCase();
}

export function detectConflicts(events: CalendarEvent[]): Conflict[] {
  const activeEvents = events
    .filter((event) => event.status !== "cancelled")
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const conflicts: Conflict[] = [];

  for (let i = 0; i < activeEvents.length; i += 1) {
    for (let j = i + 1; j < activeEvents.length; j += 1) {
      const first = activeEvents[i];
      const second = activeEvents[j];
      const people = sharedPeople(first, second);
      if (people.length === 0) continue;

      if (overlaps(first, second)) {
        conflicts.push({
          id: `conflict-overlap-${first.id}-${second.id}`,
          type: "overlap",
          severity: first.kind === "client" || second.kind === "client" ? "high" : "medium",
          status: "open",
          title: "時間重疊",
          description: `${first.title} 與 ${second.title} 時間交疊，影響 ${people.join(", ")}。`,
          affectedEmails: people,
          eventIds: [first.id, second.id],
          detectedAt: new Date().toISOString()
        });
      } else {
        const gap = minutesBetween(first.endsAt, second.startsAt);
        if (gap >= 0 && gap < MIN_BUFFER_MINUTES) {
          conflicts.push({
            id: `conflict-buffer-${first.id}-${second.id}`,
            type: "short_buffer",
            severity: "medium",
            status: "open",
            title: "會議緩衝不足",
            description: `${first.title} 結束後 ${gap} 分鐘接著 ${second.title}，低於 ${MIN_BUFFER_MINUTES} 分鐘門檻。`,
            affectedEmails: people,
            eventIds: [first.id, second.id],
            detectedAt: new Date().toISOString()
          });
        }
      }

      if (sameTitle(first, second) && first.startsAt === second.startsAt && first.endsAt === second.endsAt) {
        conflicts.push({
          id: `conflict-duplicate-${first.id}-${second.id}`,
          type: "duplicate",
          severity: "low",
          status: "open",
          title: "疑似重複行程",
          description: `${first.title} 在不同 calendar 出現相同時間，可能是重複建立。`,
          affectedEmails: people,
          eventIds: [first.id, second.id],
          detectedAt: new Date().toISOString()
        });
      }
    }
  }

  const byAttendee = new Map<string, CalendarEvent[]>();
  for (const event of activeEvents) {
    for (const email of new Set([event.ownerEmail, ...event.attendees])) {
      byAttendee.set(email, [...(byAttendee.get(email) || []), event]);
    }
  }

  for (const [email, attendeeEvents] of byAttendee.entries()) {
    const totalMinutes = attendeeEvents.reduce((sum, event) => sum + minutesBetween(event.startsAt, event.endsAt), 0);
    if (totalMinutes >= 180) {
      conflicts.push({
        id: `conflict-load-${email}`,
        type: "meeting_load",
        severity: "medium",
        status: "open",
        title: "連續會議負荷偏高",
        description: `${email} 本週樣本行程累計 ${Math.round(totalMinutes / 60)} 小時以上，建議檢查是否需要保留緩衝時間。`,
        affectedEmails: [email],
        eventIds: attendeeEvents.map((event) => event.id),
        detectedAt: new Date().toISOString()
      });
    }
  }

  return conflicts;
}
