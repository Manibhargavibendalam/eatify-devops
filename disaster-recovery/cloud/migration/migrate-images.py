#!/usr/bin/env python3

import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import tempfile
import time
from pathlib import Path
from datetime import datetime, timezone

os.umask(0o077)

parser = argparse.ArgumentParser()

mode = parser.add_mutually_exclusive_group(required=True)
mode.add_argument("--dry-run", action="store_true")
mode.add_argument("--apply", action="store_true")

parser.add_argument("--limit", type=int)
parser.add_argument("--start-index", type=int, default=1)

args = parser.parse_args()

if args.limit is not None and args.limit < 1:
    parser.error("--limit must be positive")

root = Path(__file__).resolve().parents[3]

work = Path.home() / "eatify-backups/cloud/migration"

manifest = json.loads(
    (work / "final-migration-manifest.json").read_text()
)

allowed_dirs = {
    (root / "backend/uploads").resolve(),
    (work / "recovered").resolve()
}

profile = "eatify-eks"
region = "ap-south-1"

bucket = subprocess.check_output([
    "kubectl", "--context", "eatify-eks",
    "get", "configmap", "backend-config",
    "-n", "eatify",
    "-o", "jsonpath={.data.S3_BUCKET_NAME}"
], text=True).strip()

if not bucket.startswith("eatify-dev-uploads-"):
    raise SystemExit("Unexpected destination bucket")

aws = [
    "aws", "s3api",
    "--profile", profile,
    "--region", region,
    "--no-cli-pager",
    "--cli-connect-timeout", "15",
    "--cli-read-timeout", "60"
]

def aws_call(command):

    max_attempts = 5

    transient_errors = (
        "could not connect to the endpoint",
        "connection reset",
        "connection closed",
        "connection aborted",
        "connection refused",
        "connect timeout",
        "read timeout",
        "timed out",
        "temporary failure in name resolution",
        "serviceunavailable",
        "internalerror",
        "slowdown",
        "throttling",
        "conditionalrequestconflict"
    )

    for attempt in range(1, max_attempts + 1):

        try:

            result = subprocess.run(
                aws + command,
                capture_output=True,
                text=True,
                timeout=120
            )

        except subprocess.TimeoutExpired:

            result = subprocess.CompletedProcess(
                args=aws + command,
                returncode=124,
                stdout="",
                stderr="AWS CLI operation timed out"
            )

        if result.returncode == 0:
            return result

        message = result.stderr.lower()

        retryable = any(
            marker in message
            for marker in transient_errors
        )

        if not retryable:
            return result

        if attempt == max_attempts:
            return result

        delay = 2 ** attempt

        print(
            f"Network/service error during {command[0]}. "
            f"Retry {attempt}/{max_attempts - 1} "
            f"in {delay} seconds.",
            flush=True
        )

        time.sleep(delay)

    return result

def sha256(data):
    return hashlib.sha256(data).hexdigest()

seen = set()

print("=== PRE-MIGRATION VALIDATION ===")

for item in manifest:

    filename = item["filename"]
    path = Path(item["path"])

    if not re.fullmatch(
        r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,199}"
        r"\.(jpg|jpeg|png|webp|gif|avif)",
        filename,
        re.IGNORECASE
    ):
        raise SystemExit("Invalid filename: " + filename)

    if filename in seen:
        raise SystemExit("Duplicate filename: " + filename)

    seen.add(filename)

    if item["key"] != "uploads/" + filename:
        raise SystemExit("Unexpected S3 key")

    if path.name != filename:
        raise SystemExit("Source filename mismatch")

    if path.resolve().parent not in allowed_dirs:
        raise SystemExit("Unexpected source directory")

    if not path.is_file() or path.is_symlink():
        raise SystemExit("Invalid source: " + filename)

    data = path.read_bytes()

    if not 0 < len(data) <= 5 * 1024 * 1024:
        raise SystemExit("Invalid source size")

    if len(data) != item["size"]:
        raise SystemExit("Source size changed: " + filename)

    if sha256(data) != item["sha256"]:
        raise SystemExit("Source checksum changed: " + filename)

    actual_mime = subprocess.check_output(
        ["file", "--brief", "--mime-type", str(path)],
        text=True
    ).strip()

    if actual_mime != item["mime"]:
        raise SystemExit("Source MIME changed: " + filename)

print("Manifest entries:", len(manifest))
print("Destination:", bucket)
print("Source validation: PASS")

if not 1 <= args.start_index <= len(manifest):
    parser.error("--start-index outside manifest range")

selected = manifest[args.start_index - 1:]

if args.limit is not None:
    selected = selected[:args.limit]

print("Starting manifest index:", args.start_index)

print("Selected images:", len(selected))

if args.dry_run:

    for item in selected:
        print("WOULD UPLOAD:", item["key"])

    print("DRY RUN: SUCCESS")
    raise SystemExit(0)

versioning = aws_call([
    "get-bucket-versioning",
    "--bucket", bucket
])

if versioning.returncode != 0:
    raise SystemExit(versioning.stderr)

if json.loads(versioning.stdout).get("Status") != "Enabled":
    raise SystemExit("Bucket versioning is not enabled")

results = []

stamp = datetime.now(timezone.utc).strftime(
    "%Y%m%dT%H%M%S%fZ"
)

report = work / f"migration-report-{stamp}.json"

def save_report():
    report.write_text(
        json.dumps(results, indent=2) + "\n"
    )

    report.chmod(0o600)

def verify_remote(item, destination):

    result = aws_call([
        "get-object",
        "--bucket", bucket,
        "--key", item["key"],
        "--checksum-mode", "ENABLED",
        str(destination)
    ])

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip())

    metadata = json.loads(result.stdout)
    data = destination.read_bytes()

    if len(data) != item["size"]:
        raise RuntimeError("Remote size mismatch")

    if sha256(data) != item["sha256"]:
        raise RuntimeError("Remote SHA256 mismatch")

    if metadata.get("ContentType") != item["mime"]:
        raise RuntimeError("Remote MIME mismatch")

    if metadata.get("ServerSideEncryption") != "AES256":
        raise RuntimeError("Unexpected encryption")

    return metadata.get("VersionId")

print("\n=== STARTING CONTROLLED MIGRATION ===")

with tempfile.TemporaryDirectory(dir=work) as temp:

    for index, item in enumerate(selected, 1):

        filename = item["filename"]

        entry = {
            "filename": filename,
            "key": item["key"],
            "sha256": item["sha256"]
        }

        try:

            data = Path(item["path"]).read_bytes()

            if sha256(data) != item["sha256"]:
                raise RuntimeError("Source changed")

            staged = Path(temp) / "upload-image"
            downloaded = Path(temp) / "downloaded-image"

            staged.write_bytes(data)

            checksum = base64.b64encode(
                hashlib.sha256(data).digest()
            ).decode("ascii")

            result = aws_call([
                "put-object",
                "--bucket", bucket,
                "--key", item["key"],
                "--body", str(staged),
                "--content-type", item["mime"],
                "--cache-control", "public, max-age=86400",
                "--server-side-encryption", "AES256",
                "--checksum-algorithm", "SHA256",
                "--checksum-sha256", checksum,
                "--if-none-match", "*"
            ])

            if result.returncode == 0:

                entry["upload"] = "CREATED"

            elif "PreconditionFailed" in result.stderr:

                entry["upload"] = "ALREADY_EXISTS"

            else:

                raise RuntimeError(result.stderr.strip())

            entry["version_id"] = verify_remote(
                item, downloaded
            )

            entry["status"] = "VERIFIED"

            print(
                f"[{index}/{len(selected)}]",
                filename,
                entry["upload"],
                "SHA256: PASS",
                flush=True
            )

        except Exception as error:

            entry["status"] = "FAILED"
            entry["error"] = str(error)

            results.append(entry)
            save_report()

            print("FAILED:", filename, str(error))
            print("Migration stopped.")
            print("Report:", report)

            raise SystemExit(1)

        results.append(entry)
        save_report()

print("\n=== MIGRATION SUMMARY ===")

print(
    "New uploads:",
    sum(r.get("upload") == "CREATED" for r in results)
)

print(
    "Existing objects verified:",
    sum(r.get("upload") == "ALREADY_EXISTS" for r in results)
)

print(
    "Verified images:",
    sum(r["status"] == "VERIFIED" for r in results)
)

print("Failed images: 0")
print("Report:", report)
print("S3 IMAGE MIGRATION: SUCCESS")

