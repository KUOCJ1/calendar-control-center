#!/bin/sh
set -eu

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$BACKUP_DIR/calendar_control_$TIMESTAMP.sql.gz"

mkdir -p "$BACKUP_DIR"

docker exec calendar-postgres pg_dump -U calendar calendar_control | gzip > "$FILE"
find "$BACKUP_DIR" -type f -name 'calendar_control_*.sql.gz' -mtime +"$RETENTION_DAYS" -delete

echo "Backup written: $FILE"
