#!/usr/bin/env bash

set -euo pipefail
umask 077

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_ROOT="$HOME/eatify-backups"

log() {
    printf '[%s] %s\n' "$(date -Is)" "$*"
}

mkdir -p "$BACKUP_ROOT"
chmod 700 "$BACKUP_ROOT"

exec 9>"$BACKUP_ROOT/.combined-backup.lock"

if ! flock -n 9; then
    log "ERROR: Combined backup already running."
    exit 1
fi

trap 'log "ERROR: Backup workflow failed."' ERR

log "Checking Minikube connectivity."

kubectl --context minikube \
    --request-timeout=15s \
    get node minikube >/dev/null

log "Checking application health."

curl -fsS --max-time 10 \
    http://eatify.test/api/health/ready

echo

log "Starting MongoDB backup."

"$SCRIPT_DIR/backup-mongodb.sh"

log "Starting uploads backup."

"$SCRIPT_DIR/backup-uploads.sh"

log "Verifying application health."

curl -fsS --max-time 10 \
    http://eatify.test/api/health/ready

echo


log "Applying seven-day backup retention."

"$SCRIPT_DIR/retention.sh" --apply

log "COMBINED BACKUP SUCCESSFUL"

du -sh "$BACKUP_ROOT"
