#!/usr/bin/env bash

set -euo pipefail
umask 077

CONTEXT="minikube"
NAMESPACE="eatify"
BACKUP_DIR="$HOME/eatify-backups/uploads"

log() {
    printf '[%s] %s\n' "$(date -Is)" "$*"
}

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

exec 9>"$BACKUP_DIR/.backup.lock"

if ! flock -n 9; then
    log "ERROR: Another uploads backup is running."
    exit 1
fi

kubectl --context "$CONTEXT" \
    rollout status deployment/backend \
    -n "$NAMESPACE" --timeout=60s

TIMESTAMP=$(date -u +%Y%m%dT%H%M%SZ)

BACKUP_NAME="eatify_uploads-${TIMESTAMP}.tar.gz"
BACKUP_FILE="$BACKUP_DIR/$BACKUP_NAME"

if [[ -e "$BACKUP_FILE" || -e "$BACKUP_FILE.sha256" ]]; then
    log "ERROR: Backup already exists."
    exit 1
fi

TEMP_DIR=$(mktemp -d "$BACKUP_DIR/.backup.XXXXXX")

cleanup() {
    rm -rf -- "$TEMP_DIR"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

TEMP_FILE="$TEMP_DIR/$BACKUP_NAME"

log "Starting uploads backup."

START_TIME=$(date +%s)

kubectl --context "$CONTEXT" exec \
    -n "$NAMESPACE" deployment/backend \
    -c backend -- sh -ec '
        test -d /app/uploads
        test -r /app/uploads

        tar -czf - -C /app/uploads .
    ' > "$TEMP_FILE"

test -s "$TEMP_FILE"

log "Checking compression integrity."

gzip -t "$TEMP_FILE"

log "Checking archive contents."

tar -tzf "$TEMP_FILE" > "$TEMP_DIR/archive-files.txt"

python3 - "$TEMP_FILE" <<'PY'
import sys
import tarfile
from pathlib import PurePosixPath

with tarfile.open(sys.argv[1], "r:gz") as archive:
    files = 0

    for member in archive:
        path = PurePosixPath(member.name)

        if path.is_absolute() or ".." in path.parts:
            sys.exit("ERROR: Unsafe archive path")

        if not (member.isfile() or member.isdir()):
            sys.exit("ERROR: Unsupported archive entry")

        if member.isfile():
            files += 1

    print("Archived files:", files)

    if files == 0:
        sys.exit("ERROR: Archive contains no files")
PY

log "Generating checksum."

(
    cd "$TEMP_DIR"
    sha256sum "$BACKUP_NAME" > "$BACKUP_NAME.sha256"
    sha256sum -c "$BACKUP_NAME.sha256"
)

mv -- "$TEMP_FILE" "$BACKUP_FILE"

mv -- "$TEMP_DIR/$BACKUP_NAME.sha256" \
    "$BACKUP_FILE.sha256"

chmod 600 "$BACKUP_FILE" "$BACKUP_FILE.sha256"

END_TIME=$(date +%s)

log "UPLOADS BACKUP SUCCESSFUL"
log "Duration: $((END_TIME - START_TIME)) seconds"
log "Location: $BACKUP_FILE"

ls -lh "$BACKUP_FILE" "$BACKUP_FILE.sha256"
