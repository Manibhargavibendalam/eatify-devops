#!/usr/bin/env bash

set -euo pipefail
umask 077

CONTAINER="eatify-cloud-restore"
SOURCE_DB="test"
TARGET_DB="eatify_cloud_restore"

BACKUP_DIR="$HOME/eatify-backups/cloud/mongodb"

log() {
    printf '[%s] %s\n' "$(date -Is)" "$*"
}

if [[ $# -ne 1 ]]; then
    echo "Usage: $0 <backup-filename>"
    exit 1
fi

BACKUP_NAME="$1"

if [[ ! "$BACKUP_NAME" =~ ^eatify-cloud-[0-9]{8}T[0-9]{6}Z\.archive\.gz$ ]]; then
    log "ERROR: Invalid backup filename."
    exit 1
fi

BACKUP_FILE="$BACKUP_DIR/$BACKUP_NAME"

test -f "$BACKUP_FILE"
test -f "$BACKUP_FILE.sha256"

exec 9>"$BACKUP_DIR/.restore.lock"

if ! flock -n 9; then
    log "Another restore is already running."
    exit 1
fi

log "Checking backup integrity."

(
    cd "$BACKUP_DIR"

    sha256sum -c "$BACKUP_NAME.sha256"

    gzip -t "$BACKUP_NAME"
)

log "Checking recovery container."

RUNNING=$(docker inspect \
    --format '{{.State.Running}}' "$CONTAINER")

NETWORK=$(docker inspect \
    --format '{{.HostConfig.NetworkMode}}' "$CONTAINER")

if [[ "$RUNNING" != "true" ]]; then
    log "ERROR: Recovery container is not running."
    exit 1
fi

if [[ "$NETWORK" != "none" ]]; then
    log "ERROR: Recovery container is not isolated."
    exit 1
fi

docker exec "$CONTAINER" \
    mongosh --quiet \
    --eval '
        const target = db.getSiblingDB(
            "eatify_cloud_restore"
        );

        if (target.getCollectionNames().length !== 0) {
            throw new Error("Restore target is not empty");
        }

        print("Restore destination: EMPTY");
    '

log "Starting isolated database restoration."

START_TIME=$(date +%s%N)

docker exec -i "$CONTAINER" \
    mongorestore \
    --host=127.0.0.1 \
    --port=27017 \
    --archive \
    --gzip \
    --nsInclude="${SOURCE_DB}.*" \
    --nsFrom="${SOURCE_DB}.*" \
    --nsTo="${TARGET_DB}.*" \
    --stopOnError < "$BACKUP_FILE"

END_TIME=$(date +%s%N)

python3 - "$START_TIME" "$END_TIME" <<'PY'
import sys

duration = (
    int(sys.argv[2]) - int(sys.argv[1])
) / 1e9

print(f"Restore duration: {duration:.3f} seconds")
PY

log "CLOUD MONGODB RESTORE: SUCCESS"
log "Target database: $TARGET_DB"

