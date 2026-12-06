#!/usr/bin/env bash

set -euo pipefail
umask 077

MODE="${1:---dry-run}"

case "$MODE" in
    --dry-run|--apply) ;;
    *)
        echo "Usage: $0 [--dry-run|--apply]"
        exit 1
        ;;
esac

python3 - "$MODE" <<'PY'
import sys
import re
import time
import hashlib
import fcntl
import subprocess
from pathlib import Path

mode = sys.argv[1]
root = Path.home() / "eatify-backups"

cutoff = time.time() - (7 * 24 * 60 * 60)

configurations = [
    (
        "mongodb",
        r"eatify_local-[0-9]{8}(-[0-9]{6}|T[0-9]{6}Z)\.archive\.gz"
    ),
    (
        "uploads",
        r"eatify_uploads-[0-9]{8}T[0-9]{6}Z\.tar\.gz"
    )
]

def valid_backup(path):
    checksum = Path(str(path) + ".sha256")

    if path.is_symlink() or checksum.is_symlink():
        return False

    if not checksum.is_file():
        return False

    try:
        expected = checksum.read_text().split()[0]

        digest = hashlib.sha256()

        with path.open("rb") as file:
            for chunk in iter(lambda: file.read(1024 * 1024), b""):
                digest.update(chunk)

        if digest.hexdigest() != expected:
            return False

        result = subprocess.run(
            ["gzip", "-t", str(path)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )

        return result.returncode == 0

    except (OSError, IndexError, ValueError):
        return False

for directory, pattern in configurations:
    folder = root / directory

    print("\n===== " + directory.upper() + " =====")

    if not folder.is_dir() or folder.is_symlink():
        print("Skipping unavailable or unsafe directory.")
        continue

    with (folder / ".backup.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)

        valid = []

        for path in folder.iterdir():
            if not re.fullmatch(pattern, path.name):
                continue

            if not path.is_file() or path.is_symlink():
                continue

            if valid_backup(path):
                valid.append(path)
            else:
                print("PRESERVE INVALID:", path.name)

        valid.sort(
            key=lambda path: path.stat().st_mtime,
            reverse=True
        )

        if not valid:
            print("No integrity-valid backups found.")
            continue

        newest = valid[0]

        for path in valid:
            if path == newest:
                print("KEEP NEWEST:", path.name)
                continue

            if path.stat().st_mtime >= cutoff:
                print("KEEP RECENT:", path.name)
                continue

            if mode == "--apply":
                checksum = Path(str(path) + ".sha256")
                path.unlink()
                checksum.unlink()
                print("DELETED:", path.name)
            else:
                print("WOULD DELETE:", path.name)

print("\nRetention check completed:", mode)
PY
