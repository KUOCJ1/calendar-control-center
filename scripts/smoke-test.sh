#!/bin/sh
set -eu

BASE_URL="${BASE_URL:-https://calendar.rongrise.com}"
ADMIN_USER="${ADMIN_USER:-}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"

echo "Checking ${BASE_URL}/api/health"
curl -fsS "${BASE_URL}/api/health"
echo

if [ -n "$ADMIN_USER" ] && [ -n "$ADMIN_PASSWORD" ]; then
  echo "Checking authenticated readiness"
  curl -fsS -u "${ADMIN_USER}:${ADMIN_PASSWORD}" "${BASE_URL}/api/readiness"
  echo

  echo "Checking authenticated sync run history"
  curl -fsS -u "${ADMIN_USER}:${ADMIN_PASSWORD}" "${BASE_URL}/api/sync/runs"
  echo
else
  echo "ADMIN_USER and ADMIN_PASSWORD are empty; skipping authenticated checks."
fi
