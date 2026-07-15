import { databaseConfigured } from "./env";
import {
  getStoredCalendars,
  getStoredEvents,
  getStoredGoogleAccounts,
  getStoredMembers,
  getStoredNotificationLogs,
  getStoredNotificationRules
} from "./repository";
import { calendars, events, members, notificationLogs, notificationRules } from "./seed";
import type { CalendarEvent, EventSource, GoogleAccountStatus, Member, NotificationLog, NotificationRule } from "./types";

export type DashboardData = {
  mode: "seed-data" | "database";
  members: Member[];
  googleAccounts: GoogleAccountStatus[];
  calendars: EventSource[];
  events: CalendarEvent[];
  notificationRules: NotificationRule[];
  notificationLogs: NotificationLog[];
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
      notificationRules,
      notificationLogs
    };
  }

  const [dbMembers, dbGoogleAccounts, dbCalendars, dbEvents, dbNotificationRules, dbNotificationLogs] = await Promise.all([
    getStoredMembers(),
    getStoredGoogleAccounts(),
    getStoredCalendars(),
    getStoredEvents(),
    getStoredNotificationRules(),
    getStoredNotificationLogs()
  ]);

  return {
    mode: "database",
    members: dbMembers,
    googleAccounts: dbGoogleAccounts,
    calendars: dbCalendars,
    events: dbEvents,
    notificationRules: dbNotificationRules,
    notificationLogs: dbNotificationLogs
  };
}
