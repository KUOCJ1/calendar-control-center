# Calendar Control Center

榕耀管理顧問內部使用的 Google Calendar 整合、衝突分析與 Email 通知中控台。

完整部署交接清單請看：

```text
DEPLOYMENT_HANDOFF.md
```

## V1 範圍

- Google Calendar 只讀整合。
- 支援公司帳號與個人 Gmail。
- 週視圖整合多個 calendar。
- 衝突分析：時間重疊、緩衝不足、重複事件、連續會議過長。
- Gmail SMTP 通知：每日摘要、衝突通知、會議提醒、週報。
- 第二階段才做建立 / 修改 Google Calendar 行程。

## 本機啟動

```bash
npm install
npm run dev
```

開啟：

```text
http://localhost:4174
```

健康檢查：

```text
http://localhost:4174/api/health
```

## API

```text
GET  /api/health
GET  /api/data
POST /api/sync
GET  /api/sync/runs
POST /api/conflicts/:id/acknowledge
GET  /api/google/oauth/start
GET  /api/google/oauth/callback
GET  /api/google/accounts
GET  /api/google/calendars
POST /api/notifications/test
POST /api/jobs/daily-digest
POST /api/jobs/conflict-alert
POST /api/jobs/meeting-reminders
POST /api/jobs/weekly-report
```

未設定憑證時，Google 與 SMTP 相關 API 會安全降級成 `seed-data`、`preview-only` 或明確回報缺少的環境變數。

## Google Calendar 設定

Google Cloud Console:

```text
Authorized redirect URI:
https://calendar.rongrise.com/api/google/oauth/callback

Scopes:
openid
email
profile
https://www.googleapis.com/auth/calendar.readonly
```

`.env` 至少要補：

```text
ADMIN_USER=admin
ADMIN_PASSWORD=
CRON_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://calendar.rongrise.com/api/google/oauth/callback
TOKEN_ENCRYPTION_KEY=
```

`ADMIN_PASSWORD` 是第一層內部保護。VPS 上一定要設定強密碼；未設定時，本機開發模式會維持開放。

`TOKEN_ENCRYPTION_KEY` 請用 32 字元以上的隨機字串，不要重複使用其他密碼。

## Gmail SMTP 設定

```text
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-gmail@gmail.com
SMTP_APP_PASSWORD=
SMTP_FROM="Calendar Control Center <your-gmail@gmail.com>"
```

請使用 Gmail App Password，不要使用 Gmail 登入密碼。

## VPS 部署

部署前先確認：

- `calendar.rongrise.com` 的 DNS A record 已指到 VPS IP。
- VPS 防火牆開放 80 / 443。
- VPS 已安裝 Docker 與 Docker Compose v2。
- 專案已放到 VPS，例如 `/opt/calendar-control-center`。

第一次部署：

```bash
cd /opt/calendar-control-center
sh scripts/deploy-vps.sh
```

第一次執行會建立 `.env`，自動產生內部密鑰，然後停止：

```text
ADMIN_PASSWORD=
CRON_SECRET=
POSTGRES_PASSWORD=
DATABASE_URL=postgresql://calendar:<POSTGRES_PASSWORD>@calendar-postgres:5432/calendar_control
TOKEN_ENCRYPTION_KEY=
```

接著編輯 `.env`，補齊外部服務：

```text
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://calendar.rongrise.com/api/google/oauth/callback
SMTP_USER=
SMTP_APP_PASSWORD=
SMTP_FROM="Calendar Control Center <your-gmail@gmail.com>"
```

部署前檢查 `.env`：

```bash
sh scripts/deploy-vps.sh
```

補完 Google/Gmail 後再執行一次，會先跑 preflight，通過後才啟動 container。這個檢查會擋下常見錯誤：placeholder 沒改、密碼太短、`APP_URL` 或 Google callback URL 不一致、Gmail SMTP 設定不合理。

Caddy 會讀取 `deploy/Caddyfile`，自動為 `calendar.rongrise.com` 申請 HTTPS，並反向代理到 `calendar-web:4174`。

除了 `/api/health` 之外，頁面與 API 都會走 Basic Auth。帳密由 `ADMIN_USER` / `ADMIN_PASSWORD` 控制。`/api/jobs/*` 可以用正確的 `x-cron-secret` 通過。

如果專案已推到 GitHub，也可以在 VPS 用：

```bash
REPO_URL=https://github.com/KUOCJ1/calendar-control-center.git sh scripts/deploy-vps.sh
```

建議建立新的 GitHub repo：`KUOCJ1/calendar-control-center`。不要把 `.env` commit 到 GitHub。`scripts/deploy-vps.sh` 第一次執行會建立 `.env` 並停止；補完 Google/Gmail 後再跑一次，會先執行 `npm run preflight`，檢查通過才會啟動 container。

本機推送可用：

```powershell
.\scripts\push-github.ps1
```

如果 GitHub repo 還沒建好，也可以先打包乾淨 zip 上傳 VPS：

```powershell
.\scripts\package-release.ps1
```

部署後檢查：

```bash
BASE_URL=https://calendar.rongrise.com ADMIN_USER=admin ADMIN_PASSWORD=<ADMIN_PASSWORD> sh scripts/smoke-test.sh
```

也可以做更完整的正式站檢查：

```bash
EXPECTED_IP=187.77.142.66 ADMIN_USER=admin ADMIN_PASSWORD=<ADMIN_PASSWORD> npm run check:production
```

這會檢查 `calendar.rongrise.com` 的 DNS A record、`/api/health`，以及 Basic Auth 後的 `/api/readiness` 和 `/api/sync/runs`。

本機或暫時測試環境也可以指定 `BASE_URL`：

```bash
DOMAIN=localhost BASE_URL=http://127.0.0.1:4174 ADMIN_USER=admin ADMIN_PASSWORD=<ADMIN_PASSWORD> npm run check:production
```

## GitHub CI

建議建立 repo：

```text
KUOCJ1/calendar-control-center
```

推到 GitHub 後，`.github/workflows/ci.yml` 會自動檢查：

- `npm ci`
- `npm run preflight`，使用 CI 專用假資料驗證設定規則
- `npm run typecheck`
- `npm run build`
- `docker compose config`
- `npm audit --audit-level=high`

## 備份

手動備份 PostgreSQL：

```bash
sh scripts/backup-postgres.sh
```

建議在 VPS cron 每天跑一次：

```text
30 2 * * * cd /path/to/calendar-control-center && sh scripts/backup-postgres.sh >> backups/backup.log 2>&1
```

## 排程

可以先複製範本：

```bash
cp deploy/cron.example deploy/cron.production
```

把 `APP_DIR` 和 `CRON_SECRET` 改成正式值，再安裝：

```bash
crontab deploy/cron.production
```

每日摘要：

```text
30 7 * * * curl -s -X POST -H "x-cron-secret: <CRON_SECRET>" https://calendar.rongrise.com/api/jobs/daily-digest >> /var/log/calendar-daily-digest.log 2>&1
```

衝突通知：

```text
*/30 * * * * curl -s -X POST -H "x-cron-secret: <CRON_SECRET>" https://calendar.rongrise.com/api/jobs/conflict-alert >> /var/log/calendar-conflict-alert.log 2>&1
```

會議提醒：

```text
*/10 * * * * curl -s -X POST -H "x-cron-secret: <CRON_SECRET>" https://calendar.rongrise.com/api/jobs/meeting-reminders >> /var/log/calendar-meeting-reminders.log 2>&1
```

週報：

```text
0 8 * * 1 curl -s -X POST -H "x-cron-secret: <CRON_SECRET>" https://calendar.rongrise.com/api/jobs/weekly-report >> /var/log/calendar-weekly-report.log 2>&1
```

## 注意

不要把 Gmail 密碼、Google client secret、refresh token、`.env` 寫入 repo。
