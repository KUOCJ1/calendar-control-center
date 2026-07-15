import { detectConflicts } from "./conflicts";
import { databaseConfigured, googleOAuthConfigured, tokenEncryptionConfigured } from "./env";
import { fetchGoogleCalendarSnapshot, listCalendarEvents } from "./google";
import {
  getAuthorizedGoogleAccounts,
  markGoogleAccountSynced,
  recordSyncRun,
  replaceOpenConflicts,
  upsertCalendars,
  upsertEvents
} from "./repository";
import { calendars, events, members } from "./seed";
import type { CalendarEvent } from "./types";

export async function runCalendarSync() {
  if (googleOAuthConfigured() && databaseConfigured() && tokenEncryptionConfigured()) {
    const accounts = await getAuthorizedGoogleAccounts();
    const allEvents: CalendarEvent[] = [];
    const syncedAccounts: string[] = [];
    const failedAccounts: string[] = [];

    for (const account of accounts) {
      try {
        const snapshot = await fetchGoogleCalendarSnapshot(account.refreshToken, account.email);
        await upsertCalendars(account.id, snapshot.calendars);
        await upsertEvents(snapshot.events);
        await markGoogleAccountSynced(account.id);
        await recordSyncRun({
          googleAccountId: account.id,
          status: "succeeded",
          message: `Synced ${snapshot.calendars.length} calendars and ${snapshot.events.length} events.`
        });
        allEvents.push(...snapshot.events);
        syncedAccounts.push(account.email);
      } catch (error) {
        failedAccounts.push(account.email);
        await recordSyncRun({
          googleAccountId: account.id,
          status: "failed",
          message: error instanceof Error ? error.message : "Unknown sync error"
        });
      }
    }

    const conflicts = detectConflicts(allEvents);
    await replaceOpenConflicts(conflicts);

    return {
      ok: true,
      mode: "database-sync",
      syncedAccounts,
      failedAccounts,
      events: allEvents.length,
      conflicts: conflicts.length
    };
  }

  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN_FOR_DEV;

  if (googleOAuthConfigured() && refreshToken) {
    const googleEvents = await listCalendarEvents(refreshToken);
    const conflicts = detectConflicts(googleEvents);

    return {
      ok: true,
      mode: "google-api-preview",
      message: "Google Calendar events were fetched and analyzed. Database persistence requires DATABASE_URL and TOKEN_ENCRYPTION_KEY.",
      events: googleEvents.length,
      conflicts: conflicts.length
    };
  }

  const conflicts = detectConflicts(events);

  return {
    ok: true,
    mode: "dry-run",
    message: "V1 sync completed with seed data. Configure Google OAuth and database settings for real sync.",
    syncedCalendars: calendars.filter((calendar) => calendar.includedInAnalysis).length,
    connectedMembers: members.filter((member) => member.connected).length,
    events: events.length,
    conflicts: conflicts.length
  };
}
