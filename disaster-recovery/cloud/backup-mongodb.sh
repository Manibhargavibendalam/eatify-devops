#!/usr/bin/env bash

set -euo pipefail
umask 077

CONTEXT="eatify-eks"
NAMESPACE="eatify"
SECRET="backend-secret"
DATABASE="test"

BACKUP_DIR="$HOME/eatify-backups/cloud/mongodb"

log() {
    printf '[%s] %s\n' "$(date -Is)" "$*"
}

for command in kubectl mongodump python3 base64 \
    gzip sha256sum flock
do
    command -v "$command" >/dev/null || {
        log "Missing dependency: $command"
        exit 1
    }
done

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

exec 9>"$BACKUP_DIR/.backup.lock"

if ! flock -n 9; then
    log "Another backup is running."
    exit 1
fi

TEMP_DIR=$(mktemp -d "$BACKUP_DIR/.backup.XXXXXX")

cleanup() {
    rm -rf -- "$TEMP_DIR"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

CONFIG="$TEMP_DIR/mongodump-config.yml"

TIMESTAMP=$(date -u +%Y%m%dT%H%M%SZ)

BACKUP_NAME="eatify-cloud-${TIMESTAMP}.archive.gz"

TEMP_FILE="$TEMP_DIR/$BACKUP_NAME"

log "Preparing secure database configuration."

kubectl --context "$CONTEXT" \
    --request-timeout=30s \
    get secret "$SECRET" \
    -n "$NAMESPACE" \
    -o jsonpath='{.data.MONGO_URI}' |
base64 --decode |
python3 -c '
import json
import sys
from urllib.parse import urlparse

uri = sys.stdin.read().strip()
parsed = urlparse(uri)

if parsed.scheme != "mongodb+srv":
    sys.exit("Unexpected database connection scheme")

if not parsed.hostname or not parsed.username or not parsed.password:
    sys.exit("Invalid MongoDB connection configuration")

if parsed.path not in ("", "/", "/test"):
    sys.exit("Unexpected database destination")

print(json.dumps({"uri": uri}))
' > "$CONFIG"

chmod 600 "$CONFIG"

log "Starting cloud MongoDB backup."

START_TIME=$(date +%s)

if ! mongodump \
    --config="$CONFIG" \
    --db="$DATABASE" \
    --archive="$TEMP_FILE" \
    --gzip > "$TEMP_DIR/mongodump.log" 2>&1
then
    log "MongoDB backup failed."
    log "Check database connectivity and backup permissions."

    exit 1
fi

rm -f "$CONFIG"

test -s "$TEMP_FILE"

log "Validating archive compression."

gzip -t "$TEMP_FILE"

log "Generating SHA256 checksum."

(
    cd "$TEMP_DIR"

    sha256sum "$BACKUP_NAME" > "$BACKUP_NAME.sha256"

    sha256sum -c "$BACKUP_NAME.sha256"
)

mv -- "$TEMP_FILE" "$BACKUP_DIR/$BACKUP_NAME"

mv -- "$TEMP_DIR/$BACKUP_NAME.sha256" \
    "$BACKUP_DIR/$BACKUP_NAME.sha256"

chmod 600 \
    "$BACKUP_DIR/$BACKUP_NAME" \
    "$BACKUP_DIR/$BACKUP_NAME.sha256"

END_TIME=$(date +%s)

log "CLOUD MONGODB BACKUP: SUCCESS"
log "Duration: $((END_TIME - START_TIME)) seconds"
log "Source database: $DATABASE"
log "Backup location: $BACKUP_DIR/$BACKUP_NAME"

ls -lh \
    "$BACKUP_DIR/$BACKUP_NAME" \
    "$BACKUP_DIR/$BACKUP_NAME.sha256"

echo "CLOUD_BACKUP_FILENAME=$BACKUP_NAME"

