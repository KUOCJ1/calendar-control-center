#!/bin/sh
set -eu

APP_DIR="${APP_DIR:-/opt/calendar-control-center}"
REPO_URL="${REPO_URL:-}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required. Install Docker before running this script." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose v2 is required. Install the docker compose plugin first." >&2
  exit 1
fi

if [ ! -d "$APP_DIR" ]; then
  if [ -z "$REPO_URL" ]; then
    echo "APP_DIR does not exist and REPO_URL is empty: $APP_DIR" >&2
    echo "Set REPO_URL=https://github.com/<owner>/<repo>.git or upload the project to APP_DIR first." >&2
    exit 1
  fi
  mkdir -p "$(dirname "$APP_DIR")"
  git clone "$REPO_URL" "$APP_DIR"
fi

cd "$APP_DIR"

if [ ! -f .env ]; then
  npm run init:env
  echo ".env was created with generated internal secrets."
  echo "Edit Google OAuth and Gmail SMTP values in .env, then run this script again." >&2
  exit 1
fi

mkdir -p backups
npm run preflight
docker compose pull
docker compose up -d --build
docker compose ps

echo "Health check:"
curl -fsS https://calendar.rongrise.com/api/health
echo
