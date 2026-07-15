import { databaseConfigured } from "./env";
import {
  getStoredCalendars,
  getStoredEvents,
  getStoredMembers,
  getStoredNotificationLogs,
  getStoredNotificationRules
} from "./repository";
import { calendars, events, members, notificationLogs, notificationRules } from "./seed";
import type { CalendarEvent, EventSource, Member, NotificationLog, NotificationRule } from "./types";

export type DashboardData = {
  mode: "seed-data" | "database";
  members: Member[];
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
      calendars,
      events,
      notificationRules,
      notificationLogs
    };
  }

  const [dbMembers, dbCalendars, dbEvents, dbNotificationRules, dbNotificationLogs] = await Promise.all([
    getStoredMembers(),
    getStoredCalendars(),
    getStoredEvents(),
    getStoredNotificationRules(),
    getStoredNotificationLogs()
  ]);

  return {
    mode: "database",
    members: dbMembers,
    calendars: dbCalendars,
    events: dbEvents,
    notificationRules: dbNotificationRules,
    notificationLogs: dbNotificationLogs
  };
}
