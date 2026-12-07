#!/usr/bin/env bash

set -euo pipefail
umask 077

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_ROOT="$HOME/eatify-backups/cloud"

mkdir -p "$BACKUP_ROOT"
chmod 700 "$BACKUP_ROOT"

exec 9>"$BACKUP_ROOT/.combined-backup.lock"

if ! flock -n 9; then
    echo "Combined backup already running."
    exit 1
fi

trap 'echo "Cloud backup workflow failed."' ERR

echo "=== Starting cloud backup workflow ==="

"$SCRIPT_DIR/backup-mongodb.sh"

echo "=== Applying backup retention ==="

"$SCRIPT_DIR/retention.sh" --apply

echo "=== Backup storage usage ==="

du -sh "$BACKUP_ROOT"

echo "CLOUD BACKUP WORKFLOW: SUCCESS"

