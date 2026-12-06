# Eatify Backup and Disaster Recovery

## Overview

Eatify implements automated local backup and recovery
for MongoDB and persistent backend uploads.

Backup archives are stored outside Kubernetes and Git
on the Ubuntu host.

## Architecture

- Source database: eatify_local
- MongoDB StatefulSet: mongodb-local
- MongoDB PVC: mongodb-data-mongodb-local-0
- Uploads PVC: backend-uploads-pvc
- Uploads mount: /app/uploads
- Kubernetes context: minikube
- Namespace: eatify
- Backup destination: ~/eatify-backups/

## Tools

- MongoDB 8.0.38
- MongoDB Database Tools 100.20.1
- mongosh 2.14.3
- Bash
- Python 3
- tar and gzip
- SHA-256
- flock
- systemd 249

## Repository Structure

    disaster-recovery/
        scripts/
            backup-mongodb.sh
            backup-uploads.sh
            backup-all.sh
            restore-mongodb.sh
            verify-restore.sh
            retention.sh
        systemd/
            eatify-backup.service
            eatify-backup.timer
        README.md

## Backup Policy

| Configuration | Value |
|---|---|
| Frequency | Daily |
| Schedule | 10:00 AM IST |
| Retention | 7 days |
| Database format | Compressed MongoDB archive |
| Uploads format | Compressed tar archive |
| Integrity | SHA-256 and gzip validation |
| Directory permissions | 700 |
| Archive permissions | 600 |
| Scheduler | systemd user timer |
| Logging | systemd journal |

## Security Controls

- Explicit local Kubernetes context.
- Application database hostname validation.
- Restricted database credentials for backup creation.
- Administrator credentials for isolated restoration.
- Credentials are not embedded in repository scripts.
- Temporary credential configuration files.
- Backup filename and destination validation.
- Temporary backup staging directories.
- File locking to prevent conflicting operations.
- No automatic deletion of corrupted archives.
- Protection of the newest integrity-valid backup.
- Recovery databases use isolated names.
- Restoration does not use the --drop option.
- Actual backup archives remain outside Git.

## Manual Backup Execution

Run from the repository root.

Database backup:

    ./disaster-recovery/scripts/backup-mongodb.sh

Uploads backup:

    ./disaster-recovery/scripts/backup-uploads.sh

Combined backup:

    ./disaster-recovery/scripts/backup-all.sh

The combined workflow validates application health,
creates both backups, checks application health again,
and applies the retention policy.

Application writes must be paused for consistent
database and uploads recovery.

## Database Restoration

List available backups:

    ls -lh ~/eatify-backups/mongodb/

Run the restoration script with the selected filename:

    ./disaster-recovery/scripts/restore-mongodb.sh \
      eatify_local-20261206T035618Z.archive.gz

The script creates a separate recovery database and
prints its name.

Verify the restored database:

    ./disaster-recovery/scripts/verify-restore.sh \
      eatify_restore_20261206T044524Z

Replace the example database name with the actual
RESTORE_DATABASE value printed by the restore script.

Verification compares collection names, document counts,
document contents and index definitions.

The source database must remain unchanged between
backup creation and integrity comparison.

## Uploads Recovery

The uploads recovery test extracts the verified archive
into a new protected directory on the Ubuntu host.

Before extraction:

- Verify the SHA-256 checksum.
- Validate gzip compression.
- Reject absolute paths and parent-directory traversal.
- Reject symbolic links and unsupported archive entries.

After extraction, compare individual SHA-256 checksums
and relative file paths against the original files.

The existing application PVC must not be overwritten
during recovery testing.

## Retention Management

Preview retention decisions:

    ./disaster-recovery/scripts/retention.sh --dry-run

Apply retention:

    ./disaster-recovery/scripts/retention.sh --apply

The retention policy removes integrity-valid archives
older than seven days, except the newest valid archive
of each backup type.

Corrupted and incomplete archives are preserved for
manual investigation.

Archive age is determined using file modification time.

## Automated Scheduling

Install the systemd user service and timer:

    mkdir -p ~/.config/systemd/user

    install -m 644 \
      disaster-recovery/systemd/eatify-backup.service \
      ~/.config/systemd/user/eatify-backup.service

    install -m 644 \
      disaster-recovery/systemd/eatify-backup.timer \
      ~/.config/systemd/user/eatify-backup.timer

    systemctl --user daemon-reload

The service paths assume the repository is located at:

    ~/Desktop/DevOps-Projects/eatify-devops

Adjust the service paths if the repository is moved.

Optionally enable user lingering:

    sudo loginctl enable-linger "$USER"

Test the service:

    systemctl --user start eatify-backup.service

Enable the daily timer:

    systemctl --user enable --now eatify-backup.timer

Inspect the schedule:

    systemctl --user list-timers --all

Inspect execution logs:

    journalctl --user -u eatify-backup.service -n 100

Disable the timer:

    systemctl --user disable --now eatify-backup.timer

## Recovery Test Results

Test date: December 6, 2026.

### MongoDB

| Measurement | Result |
|---|---|
| Documents backed up | 15 |
| Documents restored | 15 |
| Collections verified | 5 |
| Indexes verified | 7 |
| Document mismatches | 0 |
| Restoration failures | 0 |
| Manual restore duration | 0.751 seconds |
| Scripted restore duration | 0.722 seconds |

Both isolated database recovery tests passed.

### Uploaded Files

| Measurement | Result |
|---|---|
| Original files | 189 |
| Restored files | 189 |
| Original storage | 101 MiB |
| Compressed archive | 99 MiB |
| Initial backup duration | 18 seconds |
| File checksum mismatches | 0 |

All restored file paths and checksums matched.

### Retention Tests

- Dry-run preservation: PASS
- Expired valid backup deletion: PASS
- Recent backup preservation: PASS
- Corrupted backup preservation: PASS
- Last valid backup protection: PASS

Deletion tests used isolated temporary fixtures.

### Systemd Automation

- Manual service execution: PASS
- Service exit status: 0
- Combined workflow duration: approximately 16 seconds
- Retention integration: PASS
- Timer enabled and active: PASS
- User lingering: enabled
- First automatic timer-triggered execution: pending

### Application Health

The application remained ready and connected to MongoDB.
Both application PVCs remained bound.
No additional application container restarts were observed.
No active Prometheus alerts remained after testing.

## Known Limitations

- Backups are stored on the same physical laptop.
- Backup archives are not encrypted.
- Off-site backup replication is not implemented.
- Standalone MongoDB backups require a write-free period.
- Database and uploads backups are not atomic snapshots.
- Retention does not preserve synchronized recovery pairs.
- Integrity validation does not prove every archive
  can be restored successfully.
- Uploads restoration was tested on the host, not a
  replacement Kubernetes PVC.
- MongoDB restoration uses the same database server.
- Failed restores may leave partially populated
  recovery databases.
- Restored test databases require manual cleanup.
- Scheduled backups require a running Minikube cluster.
- Failed scheduled executions do not automatically retry
  or send external notifications.
- Backup recovery timings are from a synthetic dataset,
  not production RTO or RPO guarantees.

Production deployment requires encrypted off-site storage,
coordinated backups, monitored recovery objectives and
periodic restoration testing.
