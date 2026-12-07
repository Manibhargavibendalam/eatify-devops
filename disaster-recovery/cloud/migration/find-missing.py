#!/usr/bin/env python3

import os
import tarfile
import json
from pathlib import Path

home = Path.home()
work = home / "eatify-backups/cloud/migration"

missing = set(
    (work / "missing-images.txt").read_text().splitlines()
)

results = {name: [] for name in sorted(missing)}

print("=== SEARCHING BACKUP ARCHIVES ===")

archives = sorted(
    (home / "eatify-backups/uploads").glob("*.tar.gz"),
    reverse=True
)

for archive in archives:

    print("Scanning:", archive.name)

    with tarfile.open(archive, "r:gz") as tar:

        for member in tar:

            if not member.isfile():
                continue

            filename = Path(member.name).name

            if filename in missing:
                results[filename].append({
                    "type": "archive",
                    "archive": str(archive),
                    "member": member.name
                })

                print("FOUND:", filename)

print("\n=== SEARCHING LOCAL DIRECTORIES ===")

excluded = {
    "node_modules", ".git", ".terraform",
    ".venv", "venv", ".cache", "dist", "build"
}

for root in [home / "Desktop", home / "Downloads"]:

    if not root.exists():
        continue

    for directory, subdirs, files in os.walk(root):

        subdirs[:] = [
            name for name in subdirs
            if name not in excluded
        ]

        for filename in missing.intersection(files):

            path = Path(directory) / filename

            if path.is_symlink():
                continue

            results[filename].append({
                "type": "local",
                "path": str(path)
            })

            print("FOUND:", path)

found = sum(bool(value) for value in results.values())

output = work / "recovery-sources.json"

output.write_text(json.dumps(results, indent=2) + "\n")
output.chmod(0o600)

print("\n=== RECOVERY SEARCH SUMMARY ===")
print("Required:", len(missing))
print("Found:", found)
print("Still missing:", len(missing) - found)

for filename, sources in results.items():

    if not sources:
        print("NOT FOUND:", filename)

print("Recovery inventory:", output)

