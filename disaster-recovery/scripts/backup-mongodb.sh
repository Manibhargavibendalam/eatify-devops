#!/usr/bin/env bash

set -euo pipefail
umask 077

CONTEXT="minikube"
NAMESPACE="eatify"
POD="mongodb-local-0"
DATABASE="eatify_local"

BACKUP_DIR="$HOME/eatify-backups/mongodb"

log() {
    printf '[%s] %s\n' "$(date -Is)" "$*"
}

for command in kubectl python3 base64 gzip sha256sum flock
do
    command -v "$command" >/dev/null || {
        log "ERROR: Missing dependency: $command"
        exit 1
    }
done

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

exec 9>"$BACKUP_DIR/.backup.lock"

if ! flock -n 9; then
    log "ERROR: Another backup is already running."
    exit 1
fi

log "Checking Kubernetes connectivity."

kubectl --context "$CONTEXT" \
    --request-timeout=15s \
    get pod "$POD" -n "$NAMESPACE" \
    >/dev/null

kubectl --context "$CONTEXT" \
    wait --for=condition=Ready \
    "pod/$POD" -n "$NAMESPACE" \
    --timeout=60s

TIMESTAMP=$(date -u +%Y%m%dT%H%M%SZ)

BACKUP_NAME="${DATABASE}-${TIMESTAMP}.archive.gz"
BACKUP_FILE="$BACKUP_DIR/$BACKUP_NAME"

if [[ -e "$BACKUP_FILE" || -e "$BACKUP_FILE.sha256" ]]; then
    log "ERROR: Backup filename already exists."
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

log "Starting MongoDB backup."

START_TIME=$(date +%s)

kubectl --context "$CONTEXT" get secret \
    mongodb-local-app-secret \
    -n "$NAMESPACE" \
    -o jsonpath='{.data.MONGO_URI}' |
base64 --decode |
python3 -c '
import json
import sys
from urllib.parse import urlparse

uri = sys.stdin.read().strip()
parsed = urlparse(uri)

if (
    parsed.scheme != "mongodb"
    or parsed.hostname != "mongodb-local.eatify.svc.cluster.local"
    or parsed.path != "/eatify_local"
):
    sys.exit("ERROR: Unexpected database destination")

print(json.dumps({"uri": uri}))
' |
kubectl --context "$CONTEXT" exec -i \
    -n "$NAMESPACE" "$POD" \
    -c mongodb -- sh -ec '
        umask 077

        config=$(mktemp /tmp/mongodump-config.XXXXXX)

        trap "rm -f \"$config\"" EXIT

        cat > "$config"

        mongodump \
            --config="$config" \
            --db=eatify_local \
            --archive \
            --gzip
    ' > "$TEMP_FILE"

test -s "$TEMP_FILE"

log "Validating compression."

gzip -t "$TEMP_FILE"

log "Generating SHA-256 checksum."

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

log "BACKUP SUCCESSFUL"
log "Duration: $((END_TIME - START_TIME)) seconds"
log "Location: $BACKUP_FILE"

ls -lh "$BACKUP_FILE" "$BACKUP_FILE.sha256"
