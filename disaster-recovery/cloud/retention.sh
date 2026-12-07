#!/usr/bin/env bash

set -euo pipefail
umask 077

BACKUP_DIR="$HOME/eatify-backups/cloud/mongodb"
RETENTION_DAYS=7
MODE="${1:---dry-run}"

if [[ "$MODE" != "--dry-run" && "$MODE" != "--apply" ]]; then
    echo "Usage: $0 [--dry-run|--apply]"
    exit 1
fi

test -d "$BACKUP_DIR"

cd "$BACKUP_DIR"

exec 9>".backup.lock"

if ! flock -n 9; then
    echo "Backup operation already running."
    exit 1
fi

exec 8>".restore.lock"

if ! flock -n 8; then
    echo "Restore operation already running."
    exit 1
fi

mapfile -t BACKUPS < <(
    find . -maxdepth 1 -type f \
        -name 'eatify-cloud-*.archive.gz' \
        -printf '%f\n' | sort
)

LATEST=""

for ((i=${#BACKUPS[@]}-1; i>=0; i--)); do
    FILE="${BACKUPS[i]}"

    if [[ -f "$FILE.sha256" ]] &&
       sha256sum -c --status "$FILE.sha256" &&
       gzip -t "$FILE"; then

        LATEST="$FILE"
        break
    fi
done

if [[ -z "$LATEST" ]]; then
    echo "No verified backup available."
    echo "Retention aborted."
    exit 1
fi

echo "Mode: $MODE"
echo "Retention: $RETENTION_DAYS days"
echo "Preserving verified backup: $LATEST"

DELETED=0

while IFS= read -r -d '' PATHNAME; do

    FILE="${PATHNAME#./}"

    if [[ ! "$FILE" =~ ^eatify-cloud-[0-9]{8}T[0-9]{6}Z\.archive\.gz$ ]]; then
        continue
    fi

    if [[ "$FILE" == "$LATEST" ]]; then
        continue
    fi

    if [[ ! -f "$FILE.sha256" ]]; then
        echo "Skipping backup without checksum: $FILE"
        continue
    fi

    if [[ "$MODE" == "--apply" ]]; then

        rm -- "$FILE" "$FILE.sha256"

        echo "Removed: $FILE"

    else
        echo "Would remove: $FILE"
    fi

    DELETED=$((DELETED + 1))

done < <(
    find . -maxdepth 1 -type f \
        -name 'eatify-cloud-*.archive.gz' \
        -mmin "+$((RETENTION_DAYS * 1440))" \
        -print0
)

echo "Expired backup pairs selected: $DELETED"
echo "Retention operation: SUCCESS"

