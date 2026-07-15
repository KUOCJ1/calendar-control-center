import { google } from "googleapis";
import { googleOAuthConfigured, requireEnv } from "./env";
import type { CalendarEvent, CalendarKind, EventSource } from "./types";

export const GOOGLE_CALENDAR_READONLY_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";

export type GoogleCalendarSnapshot = {
  calendars: EventSource[];
  events: CalendarEvent[];
};

export function googleScopes() {
  return (process.env.GOOGLE_SCOPES || `openid email profile ${GOOGLE_CALENDAR_READONLY_SCOPE}`)
    .split(/\s+/)
    .filter(Boolean);
}

export function getGoogleOAuthClient() {
  if (!googleOAuthConfigured()) {
    throw new Error("Google OAuth is not configured");
  }

  return new google.auth.OAuth2(
    requireEnv("GOOGLE_CLIENT_ID"),
    requireEnv("GOOGLE_CLIENT_SECRET"),
    requireEnv("GOOGLE_REDIRECT_URI")
  );
}

export function getGoogleAuthUrl(state: string) {
  const client = getGoogleOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: googleScopes(),
    state
  });
}

export async function exchangeGoogleCode(code: string) {
  const client = getGoogleOAuthClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);
  const oauth2 = google.oauth2({ auth: client, version: "v2" });
  const profile = await oauth2.userinfo.get();

  return {
    tokens,
    profile: {
      id: profile.data.id || "",
      email: profile.data.email || "",
      name: profile.data.name || profile.data.email || ""
    }
  };
}

function eventTime(value?: string | null, date?: string | null) {
  if (value) return value;
  if (date) return `${date}T00:00:00+08:00`;
  return new Date().toISOString();
}

function inferKind(calendarName: string): CalendarKind {
  const normalized = calendarName.toLowerCase();
  if (normalized.includes("22team") || normalized.includes("team")) return "team";
  if (normalized.includes("client")) return "client";
  if (normalized.includes("internal")) return "internal";
  return "personal";
}

export async function listCalendars(refreshToken: string) {
  const snapshot = await fetchGoogleCalendarSnapshot(refreshToken, "preview-account");
  return snapshot.calendars.map((calendar) => ({
    googleCalendarId: calendar.id,
    name: calendar.name,
    color: calendar.color,
    primary: false,
    accessRole: "reader"
  }));
}

export async function listCalendarEvents(refreshToken: string) {
  const snapshot = await fetchGoogleCalendarSnapshot(refreshToken, "preview-account");
  return snapshot.events;
}

export async function fetchGoogleCalendarSnapshot(refreshToken: string, accountEmail: string): Promise<GoogleCalendarSnapshot> {
  const client = getGoogleOAuthClient();
  client.setCredentials({ refresh_token: refreshToken });
  const calendarApi = google.calendar({ auth: client, version: "v3" });
  const calendarList = await calendarApi.calendarList.list({
    minAccessRole: "reader",
    showHidden: false
  });

  const timeMin = new Date();
  timeMin.setDate(timeMin.getDate() - 90);
  const timeMax = new Date();
  timeMax.setDate(timeMax.getDate() + 180);

  const calendars: EventSource[] = [];
  const events: CalendarEvent[] = [];

  for (const calendarItem of calendarList.data.items || []) {
    if (!calendarItem.id) continue;
    const name = calendarItem.summary || calendarItem.id;
    const kind = inferKind(name);
    const color = calendarItem.backgroundColor || "#2563eb";

    calendars.push({
      id: calendarItem.id,
      name,
      accountEmail,
      kind,
      color,
      includedInAnalysis: true
    });

    const eventResponse = await calendarApi.events.list({
      calendarId: calendarItem.id,
      singleEvents: true,
      orderBy: "startTime",
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      maxResults: 250
    });

    for (const item of eventResponse.data.items || []) {
      if (!item.id || item.status === "cancelled") continue;
      events.push({
        id: `${calendarItem.id}:${item.id}`,
        googleEventId: item.id,
        calendarId: calendarItem.id,
        ownerEmail: item.organizer?.email || accountEmail,
        title: item.summary || "(Untitled event)",
        startsAt: eventTime(item.start?.dateTime, item.start?.date),
        endsAt: eventTime(item.end?.dateTime, item.end?.date),
        location: item.location || undefined,
        attendees: (item.attendees || []).map((attendee) => attendee.email || "").filter(Boolean),
        kind,
        status: item.status === "tentative" ? "tentative" : "confirmed"
      });
    }
  }

  return { calendars, events };
}
