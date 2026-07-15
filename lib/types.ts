export type Role = "admin" | "member";

export type CalendarKind = "personal" | "team" | "client" | "internal";

export type EventSource = {
  id: string;
  name: string;
  accountEmail: string;
  kind: CalendarKind;
  color: string;
  includedInAnalysis: boolean;
};

export type CalendarEvent = {
  id: string;
  googleEventId: string;
  calendarId: string;
  ownerEmail: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location?: string;
  attendees: string[];
  kind: CalendarKind;
  status: "confirmed" | "tentative" | "cancelled";
};

export type ConflictType = "overlap" | "short_buffer" | "duplicate" | "meeting_load";

export type Conflict = {
  id: string;
  type: ConflictType;
  severity: "low" | "medium" | "high";
  status: "open" | "acknowledged" | "ignored" | "resolved";
  title: string;
  description: string;
  affectedEmails: string[];
  eventIds: string[];
  detectedAt: string;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  connected: boolean;
  lastSyncAt?: string;
};

export type GoogleAccountStatus = {
  id: string;
  email: string;
  tokenStatus: "pending" | "authorized" | "missing_refresh_token" | "revoked" | "error";
  lastSyncAt?: string;
  calendarCount: number;
};

export type NotificationRule = {
  id: string;
  name: string;
  enabled: boolean;
  schedule: string;
  recipients: string;
};

export type NotificationLog = {
  id: string;
  subject: string;
  recipients: string[];
  status: "sent" | "queued" | "failed";
  createdAt: string;
};

export type SyncRun = {
  id: string;
  googleAccountId?: string;
  accountEmail?: string;
  startedAt: string;
  finishedAt?: string;
  status: "running" | "succeeded" | "failed";
  message?: string;
};
