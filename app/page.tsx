import { getDashboardData } from "@/lib/dashboard-data";
import { buildDailyDigest } from "@/lib/notifications";
import { getReadinessSummary } from "@/lib/readiness";

export const dynamic = "force-dynamic";

function formatTime(value: string) {
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Taipei"
  }).format(new Date(value));
}

function formatDay(value: string) {
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    month: "numeric",
    day: "numeric",
    weekday: "short",
    timeZone: "Asia/Taipei"
  }).format(new Date(value));
}

function calendarName(id: string, calendars: Awaited<ReturnType<typeof getDashboardData>>["calendars"]) {
  return calendars.find((calendar) => calendar.id === id)?.name || "未分類";
}

function calendarColor(id: string, calendars: Awaited<ReturnType<typeof getDashboardData>>["calendars"]) {
  return calendars.find((calendar) => calendar.id === id)?.color || "#64748b";
}

function tokenStatusLabel(status: Awaited<ReturnType<typeof getDashboardData>>["googleAccounts"][number]["tokenStatus"]) {
  const labels = {
    pending: "待授權",
    authorized: "已授權",
    missing_refresh_token: "需重新授權",
    revoked: "已撤銷",
    error: "異常"
  };
  return labels[status] || status;
}

function syncStatusLabel(status: Awaited<ReturnType<typeof getDashboardData>>["syncRuns"][number]["status"]) {
  const labels = {
    running: "執行中",
    succeeded: "成功",
    failed: "失敗"
  };
  return labels[status] || status;
}

export default async function Home() {
  const { calendars, conflicts, events, googleAccounts, members, notificationLogs, notificationRules, syncRuns } = await getDashboardData();
  const digest = buildDailyDigest(events, conflicts);
  const connectedMembers = members.filter((member) => member.connected).length;
  const connectedCalendars = calendars.filter((calendar) => calendar.includedInAnalysis).length;
  const openConflicts = conflicts.filter((conflict) => conflict.status === "open").length;
  const readiness = getReadinessSummary();

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">C</span>
          <div>
            <strong>Calendar Control</strong>
            <span>Rong Rise internal</span>
          </div>
        </div>
        <nav className="nav">
          <a href="#dashboard" className="active">儀表板</a>
          <a href="#readiness">上線檢查</a>
          <a href="#week">週視圖</a>
          <a href="#conflicts">衝突中心</a>
          <a href="#notifications">通知設定</a>
          <a href="#members">成員管理</a>
        </nav>
        <section className="sidebar-note">
          <span>V1 邊界</span>
          <p>只讀整合、衝突分析、內部 Email 通知。建立或修改行程留到 V2。</p>
        </section>
      </aside>

      <section className="workspace">
        <header className="topbar" id="dashboard">
          <div>
            <p className="eyebrow">calendar.rongrise.com</p>
            <h1>跨帳號行事曆中控台</h1>
            <p>整合 Google Calendar、22team 與個人 Gmail，先把衝突和提醒管起來。</p>
          </div>
          <div className="topbar-actions">
            <a className="button-link" href="/api/google/oauth/start">連接 Google Calendar</a>
            <form action="/api/sync" method="post">
              <button type="submit">立即同步</button>
            </form>
            <a className="button-link ghost" href="/api/readiness">查看 readiness</a>
          </div>
        </header>

        <section className="metrics">
          <article>
            <span>已連接成員</span>
            <strong>{connectedMembers}/{members.length}</strong>
            <p>Google Calendar 授權狀態</p>
          </article>
          <article>
            <span>Calendar 來源</span>
            <strong>{connectedCalendars}</strong>
            <p>{googleAccounts.length} 個 Google 帳號</p>
          </article>
          <article className={openConflicts > 0 ? "danger" : ""}>
            <span>開放衝突</span>
            <strong>{openConflicts}</strong>
            <p>等待確認或處理</p>
          </article>
          <article>
            <span>上線檢查</span>
            <strong>{readiness.ready}/{readiness.total}</strong>
            <p>{readiness.complete ? "設定已完整" : "仍有部署項目待補"}</p>
          </article>
        </section>

        <section className="panel" id="readiness">
          <div className="panel-heading">
            <div>
              <h2>上線前檢查</h2>
              <p>這裡只檢查環境設定是否到位，不顯示任何密碼或 token。</p>
            </div>
            <span className={readiness.complete ? "status good" : "status warn"}>
              {readiness.complete ? "可上線" : "待設定"}
            </span>
          </div>
          <div className="readiness-grid">
            {readiness.items.map((item) => (
              <article className="readiness-item" key={item.key}>
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.detail}</p>
                </div>
                <span className={item.ready ? "status good" : "status warn"}>{item.ready ? "完成" : "缺少"}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="grid-two">
          <article className="panel" id="week">
            <div className="panel-heading">
              <div>
                <h2>整合週視圖</h2>
                <p>以來源顏色區分 calendar，先聚焦可讀性與衝突判讀。</p>
              </div>
              <span className="pill">2026/7/15 週</span>
            </div>
            <div className="timeline">
              {events.map((event) => (
                <div className="event-row" key={event.id}>
                  <div className="event-date">{formatDay(event.startsAt)}</div>
                  <div className="event-card" style={{ borderLeftColor: calendarColor(event.calendarId, calendars) }}>
                    <div>
                      <strong>{event.title}</strong>
                    <span>{calendarName(event.calendarId, calendars)}</span>
                  </div>
                  <time>{formatTime(event.startsAt)}-{formatTime(event.endsAt)}</time>
                </div>
              </div>
              ))}
            </div>
          </article>

          <article className="panel">
            <div className="panel-heading">
              <div>
                <h2>今日 Email 摘要預覽</h2>
                <p>接上 Gmail SMTP 後，這段內容會寄給內部成員。</p>
              </div>
            </div>
            <div className="mail-preview">
              <strong>{digest.subject}</strong>
              <pre>{digest.body}</pre>
            </div>
          </article>
        </section>

        <section className="panel" id="conflicts">
          <div className="panel-heading">
            <div>
              <h2>衝突中心</h2>
              <p>第一版先做偵測與提醒，不自動修改任何 Google Calendar 行程。</p>
            </div>
          </div>
          <div className="conflict-list">
            {conflicts.map((conflict) => (
              <article className={`conflict ${conflict.severity}`} key={conflict.id}>
                <div>
                  <span>{conflict.type}</span>
                  <h3>{conflict.title}</h3>
                  <p>{conflict.description}</p>
                </div>
                <form action={`/api/conflicts/${encodeURIComponent(conflict.id)}/acknowledge`} method="post">
                  <button type="submit">標記已知悉</button>
                </form>
              </article>
            ))}
          </div>
        </section>

        <section className="grid-two">
          <article className="panel" id="notifications">
            <div className="panel-heading">
              <div>
                <h2>通知設定</h2>
                <p>每日摘要、衝突通知、會議提醒、週報都已有排程端點。</p>
              </div>
            </div>
            <div className="settings-list">
              {notificationRules.map((rule) => (
                <div className="setting-row" key={rule.id}>
                  <div>
                    <strong>{rule.name}</strong>
                    <span>{rule.schedule} · {rule.recipients}</span>
                  </div>
                  <span className={rule.enabled ? "status good" : "status"}>{rule.enabled ? "啟用" : "停用"}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="panel" id="members">
            <div className="panel-heading">
              <div>
                <h2>成員與 Calendar 來源</h2>
                <p>個人 Gmail 與 22team 共享 calendar 都可納入。</p>
              </div>
            </div>
            <div className="settings-list">
              {googleAccounts.map((account) => (
                <div className="setting-row" key={account.id}>
                  <div>
                    <strong>{account.email}</strong>
                    <span>{account.calendarCount} 個 calendar · {account.lastSyncAt ? `上次同步 ${formatDay(account.lastSyncAt)} ${formatTime(account.lastSyncAt)}` : "尚未同步"}</span>
                  </div>
                  <span className={account.tokenStatus === "authorized" ? "status good" : "status warn"}>
                    {tokenStatusLabel(account.tokenStatus)}
                  </span>
                </div>
              ))}
              {calendars.map((calendar) => (
                <div className="setting-row" key={calendar.id}>
                  <div>
                    <strong>{calendar.name}</strong>
                    <span>{calendar.accountEmail} · {calendar.kind}</span>
                  </div>
                  <span className={calendar.includedInAnalysis ? "status good" : "status warn"}>
                    {calendar.includedInAnalysis ? "納入分析" : "未納入"}
                  </span>
                </div>
              ))}
              {members.map((member) => (
                <div className="setting-row" key={member.id}>
                  <div>
                    <strong>{member.name}</strong>
                    <span>{member.email}</span>
                  </div>
                  <span className={member.connected ? "status good" : "status warn"}>
                    {member.connected ? "已授權" : "待連接"}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>同步紀錄</h2>
              <p>保留最近 Google Calendar 同步結果，方便追蹤成功、失敗與權限問題。</p>
            </div>
          </div>
          <div className="log-table">
            {syncRuns.length > 0 ? (
              syncRuns.map((run) => (
                <div className="log-row" key={run.id}>
                  <strong>{run.accountEmail || run.googleAccountId || "system"}</strong>
                  <span>
                    {run.finishedAt
                      ? `${formatDay(run.finishedAt)} ${formatTime(run.finishedAt)}`
                      : `${formatDay(run.startedAt)} ${formatTime(run.startedAt)}`}
                  </span>
                  <span>{run.message || "No message"}</span>
                  <span className={`status ${run.status === "succeeded" ? "good" : "warn"}`}>
                    {syncStatusLabel(run.status)}
                  </span>
                </div>
              ))
            ) : (
              <div className="empty-state">尚無同步紀錄。完成第一次 Google 授權並執行同步後會出現在這裡。</div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>寄信紀錄</h2>
              <p>正式接上 PostgreSQL 後，這裡會追蹤每封信是否成功寄出。</p>
            </div>
          </div>
          <div className="log-table">
            {notificationLogs.map((log) => (
              <div className="log-row" key={log.id}>
                <strong>{log.subject}</strong>
                <span>{log.recipients.join(", ")}</span>
                <span className={`status ${log.status === "sent" ? "good" : "warn"}`}>{log.status}</span>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
