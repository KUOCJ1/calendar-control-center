#!/bin/sh
set -eu

OUTPUT_DIR="${OUTPUT_DIR:-release}"

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree is not clean. Commit changes before packaging." >&2
  exit 1
fi

COMMIT="$(git rev-parse --short HEAD)"
mkdir -p "$OUTPUT_DIR"
ARCHIVE_PATH="$OUTPUT_DIR/calendar-control-center-$COMMIT.zip"

git archive --format zip --output "$ARCHIVE_PATH" --prefix "calendar-control-center/" HEAD

echo "Created $ARCHIVE_PATH"
