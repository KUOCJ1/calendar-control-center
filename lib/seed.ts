import type {
  CalendarEvent,
  EventSource,
  Member,
  NotificationLog,
  NotificationRule
} from "./types";

export const members: Member[] = [
  {
    id: "mem-cj",
    name: "CJ哥",
    email: "cj@rongrise.com",
    role: "admin",
    connected: true,
    lastSyncAt: "2026-07-15T05:52:00.000Z"
  },
  {
    id: "mem-amy",
    name: "Amy",
    email: "amy.personal@gmail.com",
    role: "member",
    connected: true,
    lastSyncAt: "2026-07-15T05:48:00.000Z"
  },
  {
    id: "mem-22team",
    name: "22team",
    email: "22team@rongrise.com",
    role: "member",
    connected: false
  }
];

export const calendars: EventSource[] = [
  {
    id: "cal-cj",
    name: "CJ 個人行程",
    accountEmail: "cj@rongrise.com",
    kind: "personal",
    color: "#2563eb",
    includedInAnalysis: true
  },
  {
    id: "cal-amy",
    name: "Amy 個人 Gmail",
    accountEmail: "amy.personal@gmail.com",
    kind: "personal",
    color: "#16a34a",
    includedInAnalysis: true
  },
  {
    id: "cal-22team",
    name: "22team 團隊行事曆",
    accountEmail: "22team@rongrise.com",
    kind: "team",
    color: "#7c3aed",
    includedInAnalysis: true
  },
  {
    id: "cal-client",
    name: "客戶會議",
    accountEmail: "cj@rongrise.com",
    kind: "client",
    color: "#ea580c",
    includedInAnalysis: true
  }
];

export const events: CalendarEvent[] = [
  {
    id: "evt-1",
    googleEventId: "google_evt_1",
    calendarId: "cal-client",
    ownerEmail: "cj@rongrise.com",
    title: "A 公司經營會議",
    startsAt: "2026-07-15T09:00:00+08:00",
    endsAt: "2026-07-15T10:30:00+08:00",
    location: "台北",
    attendees: ["cj@rongrise.com", "amy.personal@gmail.com"],
    kind: "client",
    status: "confirmed"
  },
  {
    id: "evt-2",
    googleEventId: "google_evt_2",
    calendarId: "cal-22team",
    ownerEmail: "22team@rongrise.com",
    title: "22team 內容排程會議",
    startsAt: "2026-07-15T10:00:00+08:00",
    endsAt: "2026-07-15T11:00:00+08:00",
    attendees: ["cj@rongrise.com", "amy.personal@gmail.com"],
    kind: "team",
    status: "confirmed"
  },
  {
    id: "evt-3",
    googleEventId: "google_evt_3",
    calendarId: "cal-cj",
    ownerEmail: "cj@rongrise.com",
    title: "顧問案簡報整理",
    startsAt: "2026-07-15T11:10:00+08:00",
    endsAt: "2026-07-15T12:00:00+08:00",
    attendees: ["cj@rongrise.com"],
    kind: "internal",
    status: "confirmed"
  },
  {
    id: "evt-4",
    googleEventId: "google_evt_4",
    calendarId: "cal-amy",
    ownerEmail: "amy.personal@gmail.com",
    title: "B 客戶訪談",
    startsAt: "2026-07-16T13:30:00+08:00",
    endsAt: "2026-07-16T15:00:00+08:00",
    attendees: ["amy.personal@gmail.com"],
    kind: "client",
    status: "confirmed"
  },
  {
    id: "evt-5",
    googleEventId: "google_evt_5",
    calendarId: "cal-cj",
    ownerEmail: "cj@rongrise.com",
    title: "B 客戶訪談",
    startsAt: "2026-07-16T13:30:00+08:00",
    endsAt: "2026-07-16T15:00:00+08:00",
    attendees: ["cj@rongrise.com"],
    kind: "client",
    status: "confirmed"
  },
  {
    id: "evt-6",
    googleEventId: "google_evt_6",
    calendarId: "cal-22team",
    ownerEmail: "22team@rongrise.com",
    title: "週報盤點",
    startsAt: "2026-07-17T09:00:00+08:00",
    endsAt: "2026-07-17T12:20:00+08:00",
    attendees: ["cj@rongrise.com", "amy.personal@gmail.com"],
    kind: "team",
    status: "confirmed"
  }
];

export const notificationRules: NotificationRule[] = [
  {
    id: "rule-daily",
    name: "每日摘要",
    enabled: true,
    schedule: "每天 07:30",
    recipients: "每位成員"
  },
  {
    id: "rule-conflict",
    name: "衝突通知",
    enabled: true,
    schedule: "同步後即時",
    recipients: "受影響成員 + 管理員"
  },
  {
    id: "rule-reminder",
    name: "會議提醒",
    enabled: true,
    schedule: "會議前 30 分鐘",
    recipients: "事件參與者"
  },
  {
    id: "rule-weekly",
    name: "週報",
    enabled: true,
    schedule: "每週一 08:00",
    recipients: "管理員"
  }
];

export const notificationLogs: NotificationLog[] = [
  {
    id: "log-1",
    subject: "今日行程摘要：3 個會議、2 個衝突",
    recipients: ["cj@rongrise.com"],
    status: "sent",
    createdAt: "2026-07-15T07:30:00+08:00"
  },
  {
    id: "log-2",
    subject: "衝突通知：A 公司經營會議與 22team 內容排程會議",
    recipients: ["cj@rongrise.com", "amy.personal@gmail.com"],
    status: "queued",
    createdAt: "2026-07-15T10:02:00+08:00"
  }
];
