#!/bin/sh
set -eu

APP_DIR="${APP_DIR:-/opt/calendar-control-center}"
REPO_URL="${REPO_URL:-}"
NODE_IMAGE="${NODE_IMAGE:-node:24-alpine}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required. Install Docker before running this script." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose v2 is required. Install the docker compose plugin first." >&2
  exit 1
fi

run_npm_script() {
  script_name="$1"
  if command -v npm >/dev/null 2>&1; then
    npm run "$script_name"
  else
    docker run --rm -v "$PWD:/app" -w /app "$NODE_IMAGE" npm run "$script_name"
  fi
}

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
  run_npm_script init:env
  echo ".env was created with generated internal secrets."
  echo "Edit Google OAuth and Gmail SMTP values in .env, then run this script again." >&2
  exit 1
fi

mkdir -p backups
run_npm_script preflight
docker compose pull
docker compose up -d --build
docker compose ps

echo "Health check:"
curl -fsS https://calendar.rongrise.com/api/health
echo
