#!/usr/bin/env python3

import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[3]
uploads = root / "backend/uploads"

work = Path.home() / "eatify-backups/cloud/migration"

references = json.loads(
    (work / "image-references.json").read_text()
)

inventory = json.loads(
    (work / "s3-inventory.json").read_text()
)

existing = {
    item["Key"]: item
    for item in inventory.get("Contents", [])
}

allowed = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif"
}

filename_pattern = re.compile(
    r"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,199}"
    r"\.(jpg|jpeg|png|webp|gif|avif)$",
    re.IGNORECASE
)

manifest = []

filenames = sorted({
    record["filename"] for record in references
})

for filename in filenames:

    entry = {
        "filename": filename
    }

    if not filename_pattern.fullmatch(filename):
        entry["status"] = "INVALID_FILENAME"
        manifest.append(entry)
        continue

    key = f"uploads/{filename}"

    entry["key"] = key

    if key in existing:
        entry["status"] = "ALREADY_IN_S3"
        manifest.append(entry)
        continue

    path = uploads / filename

    if not path.is_file() or path.is_symlink():
        entry["status"] = "MISSING_LOCAL"
        manifest.append(entry)
        continue

    expected_mime = allowed.get(path.suffix.lower())

    actual_mime = subprocess.check_output(
        ["file", "--brief", "--mime-type", str(path)],
        text=True
    ).strip()

    entry["mime"] = actual_mime
    entry["size"] = path.stat().st_size

    if actual_mime != expected_mime:
        entry["status"] = "INVALID_MIME"

    elif entry["size"] == 0:
        entry["status"] = "EMPTY_FILE"

    elif entry["size"] > 5 * 1024 * 1024:
        entry["status"] = "OVERSIZED_FILE"

    else:
        entry["status"] = "READY"

        entry["sha256"] = hashlib.sha256(
            path.read_bytes()
        ).hexdigest()

    manifest.append(entry)

counts = Counter(
    item["status"] for item in manifest
)

print("=== LEGACY IMAGE MIGRATION AUDIT ===")

print("Total database references:", len(references))
print("Unique filenames:", len(filenames))

for status in [
    "READY",
    "ALREADY_IN_S3",
    "MISSING_LOCAL",
    "INVALID_FILENAME",
    "INVALID_MIME",
    "EMPTY_FILE",
    "OVERSIZED_FILE"
]:
    print(f"{status}: {counts[status]}")

ready = [
    item for item in manifest
    if item["status"] == "READY"
]

total_bytes = sum(
    item["size"] for item in ready
)

print(f"Total migration size: {total_bytes / 1048576:.2f} MiB")

print("\n=== FILES REQUIRING ATTENTION ===")

for item in manifest:
    if item["status"] not in ("READY", "ALREADY_IN_S3"):
        print(item["filename"], ":", item["status"])

output = work / "migration-manifest.json"

output.write_text(
    json.dumps(manifest, indent=2) + "\n"
)

output.chmod(0o600)

print("\nManifest:", output)
print("IMAGE MIGRATION AUDIT: COMPLETE")

