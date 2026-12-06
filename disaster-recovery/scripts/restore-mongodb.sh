#!/usr/bin/env bash

set -euo pipefail
umask 077

CONTEXT="minikube"
NAMESPACE="eatify"
POD="mongodb-local-0"

BACKUP_DIR="$HOME/eatify-backups/mongodb"

log() {
    printf '[%s] %s\n' "$(date -Is)" "$*"
}

if [[ $# -ne 1 ]]; then
    echo "Usage: $0 <backup-filename>"
    exit 1
fi

BACKUP_NAME="$1"

if [[ ! "$BACKUP_NAME" =~ ^eatify_local-[0-9]{8}(-[0-9]{6}|T[0-9]{6}Z)\.archive\.gz$ ]]; then
    log "ERROR: Invalid backup filename."
    exit 1
fi

BACKUP_FILE="$BACKUP_DIR/$BACKUP_NAME"

if [[ ! -d "$BACKUP_DIR" ]]; then
    log "ERROR: Backup directory missing."
    exit 1
fi

exec 8>"$BACKUP_DIR/.backup.lock"

if ! flock -s -n 8; then
    log "ERROR: Backup or retention operation in progress."
    exit 1
fi


if [[ ! -f "$BACKUP_FILE" || ! -f "$BACKUP_FILE.sha256" ]]; then
    log "ERROR: Backup or checksum file missing."
    exit 1
fi

exec 9>"$BACKUP_DIR/.restore.lock"

if ! flock -n 9; then
    log "ERROR: Another restoration is running."
    exit 1
fi

log "Verifying backup integrity."

(
    cd "$BACKUP_DIR"

    EXPECTED=$(awk 'NR==1 {print $1}' "$BACKUP_NAME.sha256")
    ACTUAL=$(sha256sum "$BACKUP_NAME" | awk '{print $1}')

    if [[ "$EXPECTED" != "$ACTUAL" ]]; then
        echo "ERROR: Checksum mismatch."
        exit 1
    fi

    gzip -t "$BACKUP_NAME"
    echo "Checksum and compression: PASS"
)

TARGET="eatify_restore_$(date -u +%Y%m%dT%H%M%SZ)"

log "Restore destination: $TARGET"

kubectl --context "$CONTEXT" \
    wait --for=condition=Ready \
    "pod/$POD" -n "$NAMESPACE" \
    --timeout=60s

log "Checking restore destination."

kubectl --context "$CONTEXT" exec \
    -n "$NAMESPACE" "$POD" \
    -c mongodb -- sh -ec '
        export RESTORE_TARGET="$1"

        mongosh --nodb --quiet --eval "
            const user = encodeURIComponent(process.env.MONGO_INITDB_ROOT_USERNAME);
            const password = encodeURIComponent(process.env.MONGO_INITDB_ROOT_PASSWORD);

            const connection = new Mongo(
                \"mongodb://\" + user + \":\" + password +
                \"@127.0.0.1:27017/admin\"
            );

            const target = connection.getDB(process.env.RESTORE_TARGET);

            if (target.getCollectionNames().length !== 0) {
                throw new Error(\"Restore target is not empty\");
            }

            print(\"Restore destination: PASS\");
        "
    ' sh "$TARGET"

START_TIME=$(date +%s%N)

log "Starting isolated restoration."

kubectl --context "$CONTEXT" exec -i \
    -n "$NAMESPACE" "$POD" \
    -c mongodb -- sh -ec '
        umask 077

        target="$1"

        config=$(mktemp /tmp/mongorestore-config.XXXXXX)

        trap "rm -f \"$config\"" EXIT

        printf "password: \"%s\"\n" \
            "$MONGO_INITDB_ROOT_PASSWORD" > "$config"

        mongorestore \
            --config="$config" \
            --host=127.0.0.1 \
            --port=27017 \
            --username="$MONGO_INITDB_ROOT_USERNAME" \
            --authenticationDatabase=admin \
            --archive \
            --gzip \
            --nsInclude="eatify_local.*" \
            --nsFrom="eatify_local.*" \
            --nsTo="$target.*" \
            --stopOnError
    ' sh "$TARGET" < "$BACKUP_FILE"

END_TIME=$(date +%s%N)

python3 - "$START_TIME" "$END_TIME" <<'PY'
import sys

duration = (int(sys.argv[2]) - int(sys.argv[1])) / 1e9

print(f"Restore duration: {duration:.3f} seconds")
PY

log "RESTORE SUCCESSFUL"

echo "RESTORE_DATABASE=$TARGET"
