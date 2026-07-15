import type { CalendarEvent, Conflict } from "./types";

function taipeiDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function timeText(value: string) {
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Taipei"
  }).format(new Date(value));
}

function dateText(value: string) {
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    timeZone: "Asia/Taipei"
  }).format(new Date(value));
}

export function buildDailyDigest(events: CalendarEvent[], conflicts: Conflict[], date = new Date()) {
  const today = taipeiDateKey(date);
  const todayEvents = events
    .filter((event) => event.startsAt.startsWith(today))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const eventLines = todayEvents.length
    ? todayEvents.map((event) => `- ${event.title} ${timeText(event.startsAt)}-${timeText(event.endsAt)}`)
    : ["- 今天沒有已同步的行程。"];

  const conflictLines = conflicts.length
    ? conflicts.slice(0, 8).map((conflict) => `- ${conflict.title}: ${conflict.description}`)
    : ["- 目前沒有偵測到開放衝突。"];

  return {
    subject: `今日行程摘要：${todayEvents.length} 個會議、${conflicts.length} 個提醒`,
    body: [
      "CJ哥，以下是今日行程摘要：",
      "",
      "今日行程：",
      ...eventLines,
      "",
      "衝突與提醒：",
      ...conflictLines,
      "",
      "此信由 Calendar Control Center 自動產生。"
    ].join("\n")
  };
}

export function buildConflictAlert(conflicts: Conflict[]) {
  const highPriority = conflicts.filter((conflict) => conflict.severity === "high");
  const listed = (highPriority.length ? highPriority : conflicts).slice(0, 10);
  const lines = listed.length
    ? listed.map((conflict) => `- [${conflict.severity}] ${conflict.title}: ${conflict.description}`)
    : ["- 目前沒有開放衝突。"];

  return {
    subject: `行事曆衝突通知：${conflicts.length} 個待確認`,
    body: [
      "以下是目前偵測到的行事曆衝突：",
      "",
      ...lines,
      "",
      "請到 Calendar Control Center 確認是否需要調整。"
    ].join("\n")
  };
}

export function buildMeetingReminder(event: CalendarEvent) {
  return {
    subject: `會議提醒：${event.title}`,
    body: [
      `會議：${event.title}`,
      `時間：${dateText(event.startsAt)} ${timeText(event.startsAt)}-${timeText(event.endsAt)}`,
      event.location ? `地點：${event.location}` : "地點：未設定",
      "",
      "此信由 Calendar Control Center 自動提醒。"
    ].join("\n")
  };
}

export function buildWeeklyReport(events: CalendarEvent[], conflicts: Conflict[], date = new Date()) {
  const weekEnd = date;
  const weekStart = new Date(date);
  weekStart.setDate(weekEnd.getDate() - 6);
  const startTime = weekStart.getTime();
  const endTime = weekEnd.getTime();
  const weekEvents = events.filter((event) => {
    const startsAt = new Date(event.startsAt).getTime();
    return startsAt >= startTime && startsAt <= endTime;
  });
  const clientEvents = weekEvents.filter((event) => event.kind === "client");
  const teamEvents = weekEvents.filter((event) => event.kind === "team");
  const highConflicts = conflicts.filter((conflict) => conflict.severity === "high");

  return {
    subject: `週報：${weekEvents.length} 個會議、${conflicts.length} 個衝突`,
    body: [
      "本週行事曆摘要：",
      "",
      `- 會議總數：${weekEvents.length}`,
      `- 客戶會議：${clientEvents.length}`,
      `- 團隊會議：${teamEvents.length}`,
      `- 開放衝突：${conflicts.length}`,
      `- 高優先衝突：${highConflicts.length}`,
      "",
      "高優先衝突：",
      ...(highConflicts.length
        ? highConflicts.slice(0, 8).map((conflict) => `- ${conflict.title}: ${conflict.description}`)
        : ["- 無"]),
      "",
      "此信由 Calendar Control Center 自動產生。"
    ].join("\n")
  };
}
