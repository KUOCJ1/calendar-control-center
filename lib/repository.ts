import { createHash, randomUUID } from "node:crypto";
import { decryptSecret } from "./crypto";
import { query } from "./db";
import type {
  CalendarEvent,
  Conflict,
  EventSource,
  GoogleAccountStatus,
  Member,
  NotificationLog,
  NotificationRule,
  SyncRun
} from "./types";

function stableId(prefix: string, value: string) {
  return `${prefix}-${createHash("sha256").update(value.toLowerCase()).digest("hex").slice(0, 16)}`;
}

export async function upsertGoogleAccount(input: {
  email: string;
  name: string;
  encryptedRefreshToken: string | null;
}) {
  const userId = stableId("user", input.email);
  const accountId = stableId("gacct", input.email);

  const users = await query<{ id: string }>(
    `INSERT INTO users (id, name, email, role, is_active)
     VALUES ($1, $2, $3, 'member', true)
     ON CONFLICT (email)
     DO UPDATE SET name = EXCLUDED.name, is_active = true
     RETURNING id`,
    [userId, input.name || input.email, input.email]
  );

  const tokenStatus = input.encryptedRefreshToken ? "authorized" : "missing_refresh_token";
  await query(
    `INSERT INTO google_accounts (id, user_id, email, encrypted_refresh_token, token_status, last_sync_at)
     VALUES ($1, $2, $3, $4, $5, NULL)
     ON CONFLICT (email)
     DO UPDATE SET
       user_id = EXCLUDED.user_id,
       encrypted_refresh_token = COALESCE(EXCLUDED.encrypted_refresh_token, google_accounts.encrypted_refresh_token),
       token_status = EXCLUDED.token_status
     RETURNING id`,
    [accountId, users[0].id, input.email, input.encryptedRefreshToken, tokenStatus]
  );

  return { userId: users[0].id, accountId };
}

export async function getAuthorizedGoogleAccounts() {
  const rows = await query<{
    id: string;
    email: string;
    encrypted_refresh_token: string;
  }>(
    `SELECT id, email, encrypted_refresh_token
     FROM google_accounts
     WHERE token_status = 'authorized'
       AND encrypted_refresh_token IS NOT NULL`
  );

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    refreshToken: decryptSecret(row.encrypted_refresh_token)
  }));
}

export async function upsertCalendars(accountId: string, calendars: EventSource[]) {
  for (const calendar of calendars) {
    await query(
      `INSERT INTO calendars (id, google_calendar_id, google_account_id, name, kind, color, included_in_analysis)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id)
       DO UPDATE SET
         name = EXCLUDED.name,
         kind = EXCLUDED.kind,
         color = EXCLUDED.color,
         included_in_analysis = EXCLUDED.included_in_analysis`,
      [
        calendar.id,
        calendar.id,
        accountId,
        calendar.name,
        calendar.kind,
        calendar.color,
        calendar.includedInAnalysis
      ]
    );
  }
}

export async function upsertEvents(events: CalendarEvent[]) {
  for (const event of events) {
    await query(
      `INSERT INTO events (
        id,
        google_event_id,
        calendar_id,
        owner_email,
        title,
        starts_at,
        ends_at,
        location,
        attendees,
        kind,
        status,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, now())
      ON CONFLICT (id)
      DO UPDATE SET
        owner_email = EXCLUDED.owner_email,
        title = EXCLUDED.title,
        starts_at = EXCLUDED.starts_at,
        ends_at = EXCLUDED.ends_at,
        location = EXCLUDED.location,
        attendees = EXCLUDED.attendees,
        kind = EXCLUDED.kind,
        status = EXCLUDED.status,
        updated_at = now()`,
      [
        event.id,
        event.googleEventId,
        event.calendarId,
        event.ownerEmail,
        event.title,
        event.startsAt,
        event.endsAt,
        event.location || null,
        JSON.stringify(event.attendees),
        event.kind,
        event.status
      ]
    );
  }
}

export async function replaceOpenConflicts(conflicts: Conflict[]) {
  await query("DELETE FROM conflicts WHERE status = 'open'");

  for (const conflict of conflicts) {
    await query(
      `INSERT INTO conflicts (
        id,
        type,
        severity,
        status,
        title,
        description,
        affected_emails,
        event_ids,
        detected_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9)
      ON CONFLICT (id)
      DO UPDATE SET
        type = EXCLUDED.type,
        severity = EXCLUDED.severity,
        status = CASE
          WHEN conflicts.status IN ('acknowledged', 'ignored', 'resolved') THEN conflicts.status
          ELSE EXCLUDED.status
        END,
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        affected_emails = EXCLUDED.affected_emails,
        event_ids = EXCLUDED.event_ids,
        detected_at = EXCLUDED.detected_at`,
      [
        conflict.id || randomUUID(),
        conflict.type,
        conflict.severity,
        conflict.status,
        conflict.title,
        conflict.description,
        JSON.stringify(conflict.affectedEmails),
        JSON.stringify(conflict.eventIds),
        conflict.detectedAt
      ]
    );
  }
}

export async function recordSyncRun(input: {
  googleAccountId?: string;
  status: "running" | "succeeded" | "failed";
  message: string;
}) {
  const id = randomUUID();
  await query(
    `INSERT INTO sync_runs (id, google_account_id, status, finished_at, message)
     VALUES ($1, $2, $3, now(), $4)`,
    [id, input.googleAccountId || null, input.status, input.message]
  );
  return id;
}

export async function getRecentSyncRuns(limit = 20) {
  return query<SyncRun>(
    `SELECT
      sync_runs.id,
      sync_runs.google_account_id AS "googleAccountId",
      google_accounts.email AS "accountEmail",
      sync_runs.started_at::text AS "startedAt",
      sync_runs.finished_at::text AS "finishedAt",
      sync_runs.status,
      sync_runs.message
     FROM sync_runs
     LEFT JOIN google_accounts ON google_accounts.id = sync_runs.google_account_id
     ORDER BY sync_runs.started_at DESC
     LIMIT $1`,
    [limit]
  );
}

export async function markGoogleAccountSynced(accountId: string) {
  await query(
    `UPDATE google_accounts
     SET last_sync_at = now(), token_status = 'authorized'
     WHERE id = $1`,
    [accountId]
  );
}

export async function getActiveRecipientEmails() {
  const rows = await query<{ email: string }>(
    `SELECT email
     FROM users
     WHERE is_active = true
     ORDER BY created_at`
  );
  return rows.map((row) => row.email);
}

export async function getAdminRecipientEmails() {
  const rows = await query<{ email: string }>(
    `SELECT email
     FROM users
     WHERE is_active = true
       AND role = 'admin'
     ORDER BY created_at`
  );
  return rows.map((row) => row.email);
}

export async function getStoredMembers() {
  return query<Member>(
    `SELECT
      users.id,
      users.name,
      users.email,
      users.role,
      COALESCE(bool_or(google_accounts.token_status = 'authorized'), false) AS connected,
      max(google_accounts.last_sync_at)::text AS "lastSyncAt"
     FROM users
     LEFT JOIN google_accounts ON google_accounts.user_id = users.id
     WHERE users.is_active = true
     GROUP BY users.id, users.name, users.email, users.role, users.created_at
     ORDER BY users.created_at`
  );
}

export async function getStoredCalendars() {
  return query<EventSource>(
    `SELECT
      calendars.id,
      calendars.name,
      google_accounts.email AS "accountEmail",
      calendars.kind,
      calendars.color,
      calendars.included_in_analysis AS "includedInAnalysis"
     FROM calendars
     JOIN google_accounts ON google_accounts.id = calendars.google_account_id
     ORDER BY calendars.created_at`
  );
}

export async function getStoredGoogleAccounts() {
  return query<GoogleAccountStatus>(
    `SELECT
      google_accounts.id,
      google_accounts.email,
      google_accounts.token_status AS "tokenStatus",
      google_accounts.last_sync_at::text AS "lastSyncAt",
      COUNT(calendars.id)::int AS "calendarCount"
     FROM google_accounts
     LEFT JOIN calendars ON calendars.google_account_id = google_accounts.id
     GROUP BY google_accounts.id, google_accounts.email, google_accounts.token_status, google_accounts.last_sync_at, google_accounts.created_at
     ORDER BY google_accounts.created_at`
  );
}

export async function getStoredEvents() {
  return query<CalendarEvent>(
    `SELECT
      id,
      google_event_id AS "googleEventId",
      calendar_id AS "calendarId",
      owner_email AS "ownerEmail",
      title,
      starts_at::text AS "startsAt",
      ends_at::text AS "endsAt",
      location,
      COALESCE(attendees, '[]'::jsonb) AS attendees,
      kind,
      status
     FROM events
     ORDER BY starts_at`
  );
}

export async function getOpenConflicts() {
  return query<Conflict>(
    `SELECT
      id,
      type,
      severity,
      status,
      title,
      description,
      COALESCE(affected_emails, '[]'::jsonb) AS "affectedEmails",
      COALESCE(event_ids, '[]'::jsonb) AS "eventIds",
      detected_at::text AS "detectedAt"
     FROM conflicts
     WHERE status = 'open'
     ORDER BY detected_at DESC`
  );
}

export async function acknowledgeConflict(id: string) {
  const rows = await query<{ id: string }>(
    `UPDATE conflicts
     SET status = 'acknowledged'
     WHERE id = $1
       AND status = 'open'
     RETURNING id`,
    [id]
  );
  return rows.length > 0;
}

export async function getStoredNotificationRules() {
  return query<NotificationRule>(
    `SELECT
      id,
      name,
      enabled,
      schedule,
      recipients
     FROM notification_rules
     ORDER BY name`
  );
}

export async function getStoredNotificationLogs() {
  return query<NotificationLog>(
    `SELECT
      id,
      subject,
      COALESCE(recipients, '[]'::jsonb) AS recipients,
      status,
      created_at::text AS "createdAt"
     FROM notification_logs
     ORDER BY created_at DESC
     LIMIT 50`
  );
}

export async function recordNotificationLog(input: Omit<NotificationLog, "id" | "createdAt"> & { errorMessage?: string }) {
  const id = randomUUID();
  await query(
    `INSERT INTO notification_logs (id, subject, recipients, status, error_message)
     VALUES ($1, $2, $3::jsonb, $4, $5)`,
    [id, input.subject, JSON.stringify(input.recipients), input.status, input.errorMessage || null]
  );
  return id;
}
