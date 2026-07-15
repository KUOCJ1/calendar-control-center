# Calendar Control Center Deployment Handoff

This file is the operational checklist for publishing and deploying the V1 calendar app.

## 1. Current Local State

- Local project: `C:\Users\User\Documents\Codex\calendar-control-center`
- Git branch: `main`
- Initial commit: `312d612 Initial calendar control center`
- Target GitHub repo: `https://github.com/KUOCJ1/calendar-control-center`
- Target domain: `calendar.rongrise.com`
- Target VPS IP: `187.77.142.66`

## 2. Create GitHub Repo

Create a new GitHub repository:

```text
Owner: KUOCJ1
Repository name: calendar-control-center
Visibility: private recommended
Initialize with README: no
Add .gitignore: no
Add license: no
```

Then push from the project folder:

```powershell
.\scripts\push-github.ps1
```

Manual fallback:

```powershell
git remote add origin https://github.com/KUOCJ1/calendar-control-center.git
git push -u origin main
```

After pushing, confirm GitHub Actions runs the CI workflow:

```text
.github/workflows/ci.yml
```

The workflow should pass:

- npm ci
- npm run preflight
- npm run typecheck
- npm run build
- docker compose config
- npm audit --audit-level=high

## 2A. No-GitHub Fallback: Release Zip

If the GitHub repo is not ready yet, create a clean zip package from committed files:

```powershell
.\scripts\package-release.ps1
```

This creates:

```text
release/calendar-control-center-<commit>.zip
```

Upload the zip to the VPS, then unpack it:

```bash
mkdir -p /opt
cd /opt
unzip calendar-control-center-<commit>.zip
cd calendar-control-center
```

Continue from section 5.

## 3. DNS

Create or update this DNS record:

```text
Type: A
Name: calendar
Value: 187.77.142.66
TTL: default or 300
```

Verify from the project folder:

```bash
EXPECTED_IP=187.77.142.66 npm run check:production
```

Before deployment this will fail on `/api/health`, but DNS should resolve to `187.77.142.66`.

## 4. VPS Preparation

On an Ubuntu VPS, install Git, Docker, Docker Compose v2, unzip, and open firewall ports:

```bash
sudo sh scripts/vps-bootstrap-ubuntu.sh
```

The script opens:

```text
OpenSSH
80/tcp
443/tcp
```

If the project is not on the VPS yet, install the minimum upload/unzip tools manually first:

```bash
sudo apt-get update
sudo apt-get install -y git ca-certificates curl unzip
```

Clone the repo:

```bash
mkdir -p /opt
cd /opt
git clone https://github.com/KUOCJ1/calendar-control-center.git
cd calendar-control-center
```

If using the release zip fallback, skip cloning and use the unpacked `/opt/calendar-control-center` folder.

## 5. Create Production Env

The deploy script can run project npm scripts either with local `npm` or with the `node:24-alpine` Docker image. Node.js does not need to be installed directly on the VPS.

Generate local secrets:

```bash
sh scripts/deploy-vps.sh
```

On the first run, this creates `.env`, generates secrets, then stops. It generates:

- ADMIN_PASSWORD
- CRON_SECRET
- POSTGRES_PASSWORD
- DATABASE_URL
- TOKEN_ENCRYPTION_KEY

Then edit `.env` and fill:

```text
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SMTP_USER=
SMTP_APP_PASSWORD=
SMTP_FROM="Calendar Control Center <your-gmail@gmail.com>"
```

Run:

```bash
sh scripts/deploy-vps.sh
```

The second run performs preflight and deploys the containers. Do not continue until preflight passes.

## 6. Google OAuth

In Google Cloud Console, create an OAuth client.

Authorized redirect URI:

```text
https://calendar.rongrise.com/api/google/oauth/callback
```

Scopes:

```text
openid
email
profile
https://www.googleapis.com/auth/calendar.readonly
```

V1 only needs read-only calendar access. Creating or modifying Google Calendar events is V2.

## 7. Gmail SMTP

Use Gmail App Password, not the Gmail login password.

`.env` values:

```text
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<gmail-address>
SMTP_APP_PASSWORD=<gmail-app-password>
SMTP_FROM="Calendar Control Center <gmail-address>"
```

## 8. Deploy

On the VPS:

```bash
sh scripts/deploy-vps.sh
```

Manual fallback:

```bash
npm run preflight
docker compose up -d --build
docker compose ps
```

Caddy should automatically issue HTTPS for `calendar.rongrise.com`.

## 9. Post-Deploy Verification

Health:

```bash
curl -fsS https://calendar.rongrise.com/api/health
```

Connected Google accounts and calendar sources:

```bash
curl -fsS -u "admin:<ADMIN_PASSWORD>" https://calendar.rongrise.com/api/google/accounts
```

Conflict acknowledgement:

```bash
curl -fsS -u "admin:<ADMIN_PASSWORD>" -X POST https://calendar.rongrise.com/api/conflicts/<CONFLICT_ID>/acknowledge
```

Readiness:

```bash
BASE_URL=https://calendar.rongrise.com ADMIN_USER=admin ADMIN_PASSWORD=<ADMIN_PASSWORD> sh scripts/smoke-test.sh
```

This checks `/api/health`, authenticated `/api/readiness`, and authenticated `/api/sync/runs`.

Full production check:

```bash
EXPECTED_IP=187.77.142.66 ADMIN_USER=admin ADMIN_PASSWORD=<ADMIN_PASSWORD> npm run check:production
```

For local or staging checks, override `DOMAIN` and `BASE_URL`.

Manual sync:

```bash
curl -fsS -u "admin:<ADMIN_PASSWORD>" -X POST https://calendar.rongrise.com/api/sync
```

Recent sync runs:

```bash
curl -fsS -u "admin:<ADMIN_PASSWORD>" https://calendar.rongrise.com/api/sync/runs
```

## 10. Connect Calendars

Open:

```text
https://calendar.rongrise.com
```

Use Basic Auth:

```text
Username: admin
Password: value from ADMIN_PASSWORD
```

Then click:

```text
Connect Google Calendar
```

After Google authorization, the browser should return to the dashboard member/calendar section.

Connect CJ's Gmail first, then connect 22team or shared calendar accounts.

## 11. Cron

Create production cron file:

```bash
cp deploy/cron.example deploy/cron.production
```

Edit:

```text
APP_DIR=/opt/calendar-control-center
CRON_SECRET=<CRON_SECRET from .env>
```

Install:

```bash
crontab deploy/cron.production
```

## 12. Backup

Manual backup:

```bash
sh scripts/backup-postgres.sh
```

Backups are written to:

```text
backups/
```

## 13. Known External Blockers

These are not solved by code and must be completed in external systems:

- GitHub repo creation
- DNS A record for `calendar.rongrise.com`
- VPS terminal access
- Google OAuth credentials
- Gmail App Password
- First Google Calendar authorization
