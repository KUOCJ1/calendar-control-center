INSERT INTO users (id, name, email, role, is_active)
VALUES
  ('mem-cj', 'CJ哥', 'cj@rongrise.com', 'admin', true),
  ('mem-amy', 'Amy', 'amy.personal@gmail.com', 'member', true),
  ('mem-22team', '22team', '22team@rongrise.com', 'member', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO google_accounts (id, user_id, email, token_status, last_sync_at)
VALUES
  ('gacct-cj', 'mem-cj', 'cj@rongrise.com', 'pending', NULL),
  ('gacct-amy', 'mem-amy', 'amy.personal@gmail.com', 'pending', NULL),
  ('gacct-22team', 'mem-22team', '22team@rongrise.com', 'pending', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO calendars (id, google_calendar_id, google_account_id, name, kind, color, included_in_analysis)
VALUES
  ('cal-cj', 'seed-cj-primary', 'gacct-cj', 'CJ 個人行程', 'personal', '#2563eb', true),
  ('cal-amy', 'seed-amy-primary', 'gacct-amy', 'Amy 個人 Gmail', 'personal', '#16a34a', true),
  ('cal-22team', 'seed-22team-shared', 'gacct-22team', '22team 團隊行事曆', 'team', '#7c3aed', true),
  ('cal-client', 'seed-client', 'gacct-cj', '客戶會議', 'client', '#ea580c', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO events (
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
  status
)
VALUES
  ('evt-1', 'google_evt_1', 'cal-client', 'cj@rongrise.com', 'A 公司經營會議', '2026-07-15T09:00:00+08:00', '2026-07-15T10:30:00+08:00', '台北', '["cj@rongrise.com", "amy.personal@gmail.com"]', 'client', 'confirmed'),
  ('evt-2', 'google_evt_2', 'cal-22team', '22team@rongrise.com', '22team 內容排程會議', '2026-07-15T10:00:00+08:00', '2026-07-15T11:00:00+08:00', NULL, '["cj@rongrise.com", "amy.personal@gmail.com"]', 'team', 'confirmed'),
  ('evt-3', 'google_evt_3', 'cal-cj', 'cj@rongrise.com', '顧問案簡報整理', '2026-07-15T11:10:00+08:00', '2026-07-15T12:00:00+08:00', NULL, '["cj@rongrise.com"]', 'internal', 'confirmed'),
  ('evt-4', 'google_evt_4', 'cal-amy', 'amy.personal@gmail.com', 'B 客戶訪談', '2026-07-16T13:30:00+08:00', '2026-07-16T15:00:00+08:00', NULL, '["amy.personal@gmail.com"]', 'client', 'confirmed'),
  ('evt-5', 'google_evt_5', 'cal-cj', 'cj@rongrise.com', 'B 客戶訪談', '2026-07-16T13:30:00+08:00', '2026-07-16T15:00:00+08:00', NULL, '["cj@rongrise.com"]', 'client', 'confirmed'),
  ('evt-6', 'google_evt_6', 'cal-22team', '22team@rongrise.com', '週報盤點', '2026-07-17T09:00:00+08:00', '2026-07-17T12:20:00+08:00', NULL, '["cj@rongrise.com", "amy.personal@gmail.com"]', 'team', 'confirmed')
ON CONFLICT (id) DO NOTHING;

INSERT INTO notification_rules (id, name, enabled, schedule, recipients)
VALUES
  ('rule-daily', '每日摘要', true, '每天 07:30', '每位成員'),
  ('rule-conflict', '衝突通知', true, '同步後即時', '受影響成員 + 管理員'),
  ('rule-reminder', '會議提醒', true, '會議前 30 分鐘', '事件參與者'),
  ('rule-weekly', '週報', true, '每週一 08:00', '管理員')
ON CONFLICT (id) DO NOTHING;

INSERT INTO notification_logs (id, subject, recipients, status, created_at)
VALUES
  ('log-1', '今日行程摘要：3 個會議、2 個衝突', '["cj@rongrise.com"]', 'sent', '2026-07-15T07:30:00+08:00'),
  ('log-2', '衝突通知：A 公司經營會議與 22team 內容排程會議', '["cj@rongrise.com", "amy.personal@gmail.com"]', 'queued', '2026-07-15T10:02:00+08:00')
ON CONFLICT (id) DO NOTHING;
