#!/usr/bin/env python3

import json
import hashlib
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[3]

work = Path.home() / "eatify-backups/cloud/migration"

original = root / "backend/uploads"
recovered = work / "recovered"

manifest = json.loads(
    (work / "migration-manifest.json").read_text()
)

ready = []
unavailable = []

for item in manifest:

    filename = item["filename"]
    status = item["status"]

    if status == "READY":
        path = original / filename
        source = "original"

    elif status in (
        "INVALID_MIME",
        "OVERSIZED_FILE",
        "MISSING_LOCAL"
    ):
        path = recovered / filename
        source = "recovered"

    else:
        unavailable.append(item)
        continue

    if not path.is_file() or path.is_symlink():
        unavailable.append(item)
        continue

    expected_mime = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".gif": "image/gif",
        ".avif": "image/avif"
    }[path.suffix.lower()]

    mime = subprocess.check_output(
        ["file", "--brief", "--mime-type", str(path)],
        text=True
    ).strip()

    size = path.stat().st_size

    if mime != expected_mime:
        raise RuntimeError(
            f"Invalid MIME type: {filename}"
        )

    if not 0 < size <= 5 * 1024 * 1024:
        raise RuntimeError(
            f"Invalid file size: {filename}"
        )

    digest = hashlib.sha256(
        path.read_bytes()
    ).hexdigest()

    if source == "original" and digest != item["sha256"]:
        raise RuntimeError(
            f"Original image changed: {filename}"
        )

    ready.append({
        "filename": filename,
        "key": "uploads/" + filename,
        "path": str(path.resolve()),
        "source": source,
        "mime": mime,
        "size": size,
        "sha256": digest
    })

output = work / "final-migration-manifest.json"

output.write_text(
    json.dumps(ready, indent=2) + "\n"
)

output.chmod(0o600)

report = work / "unavailable-images.json"

report.write_text(
    json.dumps(unavailable, indent=2) + "\n"
)

report.chmod(0o600)

total = sum(item["size"] for item in ready)

print("=== FINAL MIGRATION MANIFEST ===")

print("Total references:", len(manifest))
print("Ready for migration:", len(ready))

print(
    "Original images:",
    sum(i["source"] == "original" for i in ready)
)

print(
    "Recovered/repaired images:",
    sum(i["source"] == "recovered" for i in ready)
)

print("Unavailable:", len(unavailable))
print(f"Migration size: {total / 1048576:.2f} MiB")

print("\n=== UNAVAILABLE IMAGES ===")

for item in unavailable:
    print(item["filename"], ":", item["status"])

print("\nManifest:", output)
print("Unavailable image report:", report)

print("FINAL MANIFEST: SUCCESS")

