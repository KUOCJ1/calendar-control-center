import { databaseConfigured } from "./env";
import { detectConflicts } from "./conflicts";
import {
  getStoredCalendars,
  getStoredEvents,
  getStoredGoogleAccounts,
  getStoredMembers,
  getOpenConflicts,
  getRecentSyncRuns,
  getStoredNotificationLogs,
  getStoredNotificationRules
} from "./repository";
import { calendars, events, members, notificationLogs, notificationRules } from "./seed";
import type { CalendarEvent, Conflict, EventSource, GoogleAccountStatus, Member, NotificationLog, NotificationRule, SyncRun } from "./types";

export type DashboardData = {
  mode: "seed-data" | "database";
  members: Member[];
  googleAccounts: GoogleAccountStatus[];
  calendars: EventSource[];
  events: CalendarEvent[];
  conflicts: Conflict[];
  notificationRules: NotificationRule[];
  notificationLogs: NotificationLog[];
  syncRuns: SyncRun[];
};

export async function getDashboardData(): Promise<DashboardData> {
  if (!databaseConfigured()) {
    return {
      mode: "seed-data",
      members,
      googleAccounts: [
        {
          id: "gacct-seed-cj",
          email: "cj@rongrise.com",
          tokenStatus: "authorized",
          lastSyncAt: "2026-07-15T05:52:00.000Z",
          calendarCount: calendars.length
        }
      ],
      calendars,
      events,
      conflicts: detectConflicts(events),
      notificationRules,
      notificationLogs,
      syncRuns: [
        {
          id: "sync-seed-1",
          googleAccountId: "gacct-seed-cj",
          accountEmail: "cj@rongrise.com",
          startedAt: "2026-07-15T05:52:00.000Z",
          finishedAt: "2026-07-15T05:52:30.000Z",
          status: "succeeded",
          message: "Seed preview sync completed."
        }
      ]
    };
  }

  const [dbMembers, dbGoogleAccounts, dbCalendars, dbEvents, dbConflicts, dbNotificationRules, dbNotificationLogs, dbSyncRuns] = await Promise.all([
    getStoredMembers(),
    getStoredGoogleAccounts(),
    getStoredCalendars(),
    getStoredEvents(),
    getOpenConflicts(),
    getStoredNotificationRules(),
    getStoredNotificationLogs(),
    getRecentSyncRuns()
  ]);

  return {
    mode: "database",
    members: dbMembers,
    googleAccounts: dbGoogleAccounts,
    calendars: dbCalendars,
    events: dbEvents,
    conflicts: dbConflicts,
    notificationRules: dbNotificationRules,
    notificationLogs: dbNotificationLogs,
    syncRuns: dbSyncRuns
  };
}
