# Eatify Security Engineering

## Overview

This directory documents the security controls implemented
and verified in the local Eatify DevOps environment.

The objective is defense in depth through container isolation,
network restrictions, credential management, vulnerability
scanning and least-privilege deployment access.

## 1. Container hardening

| Component | UID:GID | Root filesystem | Capabilities |
|---|---|---|---|
| Backend | 1000:1000 | Read-only | None |
| Customer frontend | 101:101 | Read-only | None |
| Vendor dashboard | 101:101 | Read-only | None |
| MongoDB | 999:999 | Read-only | None |
| Uploads initializer | 0:0 | Read-only | CHOWN, DAC_OVERRIDE, FOWNER |

Application containers use RuntimeDefault seccomp filtering
and disable privilege escalation.

The uploads initializer is a deliberate root-running exception
for persistent storage ownership and permission management.

Application uploads use directories with mode 750 and files
with mode 640.

The existing MongoDB data directory uses mode 700.

## 2. Frontend security

Both Nginx frontends run as non-root users on port 8080.

Kubernetes Services retain port 80 and forward to the
unprivileged container port.

Writable temporary files are isolated from the read-only
root filesystem.

Dynamic DNS resolution allows frontend startup before
the backend becomes available.

The container test script verifies:

- Non-root execution.
- Zero effective and bounding capabilities.
- Seccomp filtering.
- Disabled privilege escalation.
- Read-only root filesystem.
- Writable temporary storage.
- Startup without backend DNS.
- Dynamic backend DNS recovery.
- API and uploads proxy behavior.
- No container restarts during the test.

Run the tests against locally built images:

    bash security/scripts/test-frontend-container.sh \
      eatify-customer:security-v1

    bash security/scripts/test-frontend-container.sh \
      eatify-vendor:security-v1

## 3. Kubernetes network isolation

Three ingress NetworkPolicies protect application workloads.

Allowed communication:

- Traefik to frontend containers on TCP 8080.
- Customer and vendor frontends to backend on TCP 4000.
- Prometheus server to backend metrics on TCP 9464.
- Backend to MongoDB on TCP 27017.

Unauthorized access was tested from separate namespaces
and unrelated pods in the application namespace.

Frontend access to MongoDB and backend metrics was blocked.

The policies are managed separately from Helm.

## 4. Jenkins RBAC

Jenkins uses a dedicated namespace-scoped ServiceAccount.

The local deployment identity has permissions required
for Helm application lifecycle operations.

Direct access to the following operations is denied:

- ClusterRoleBinding creation.
- Namespace deletion.
- Persistent volume and PVC deletion.
- Cross-namespace Secret access.
- RBAC modification.
- NetworkPolicy modification.
- StatefulSet modification.
- ServiceAccount creation, update, patch and deletion.
- Direct pod creation and pod exec.

ServiceAccount tokens are time-limited and renewed manually.

The Jenkins kubeconfig is owned by Jenkins with mode 600.

## 5. Credential management

Local application JWT credentials are isolated from the
original application.

MongoDB uses independent local database credentials.

Grafana administrator credentials have been rotated and
synchronized with the Kubernetes Secret.

Kubernetes Secret values and authentication tokens must
never be committed to the repository.

Original project credentials must not be changed without
authorization from their owner.

## 6. Vulnerability scanning

Jenkins performs Git secret scanning with Gitleaks.

Backend dependency checks include npm audit for
production dependencies.

Trivy scans all three application images.

The current image vulnerability policy rejects:

- All CRITICAL vulnerability findings.
- HIGH vulnerability findings with available fixes.

Unfixed HIGH findings are retained in scan reports for
review and are not automatically rejected by this policy.

This is not a zero-vulnerability policy.

Security reports are excluded from Git and archived by Jenkins.

## 7. Disaster recovery

MongoDB backup and restore scripts were successfully
executed under the hardened non-root container configuration.

The local verification recovered:

- 15 documents.
- 5 collections.
- 7 indexes.

Restored document contents and index definitions matched
the original local database.

Application uploads were preserved during security rollouts.

See `disaster-recovery/README.md` for recovery procedures.

## 8. Verified local baseline

Validation performed on December 6, 2026:

- Helm revision 29 deployed successfully.
- All four application containers running.
- Both frontend websites operational.
- Three NetworkPolicies active.
- 189 uploaded files preserved.
- MongoDB authentication and connectivity verified.
- Prometheus monitoring operational.
- Jenkins authentication and authorization verified.

Full CI/CD validation of the final security commit
must be recorded separately after a successful build.

## 9. Known limitations

- Local NetworkPolicies restrict ingress, not egress.
- Node-originated traffic has NetworkPolicy exceptions.
- Labels are not a complete workload identity boundary.
- Local MongoDB traffic does not use TLS.
- MongoDB uses a single replica.
- Fresh MongoDB PVC permission initialization needs validation.
- The uploads init container retains limited root privileges.
- The workloads do not fully satisfy Restricted Pod Security.
- Temporary emptyDir mounts have permissive directory modes.
- Helm requires broad namespace-level Secret permissions.
- Deployment modification provides indirect workload privileges.
- Jenkins Docker access is effectively root-equivalent on the host.
- Jenkins token renewal is currently manual.
- PayPal sandbox credentials remain shared with the original application.
- Previously exposed Atlas credentials require owner-authorized rotation.
- The last backend image scan reported 46 unfixed HIGH findings.
- Historical Docker Compose overrides are not hardened deployments.
- AWS security and networking have not yet been runtime-validated.

The local implementation demonstrates production-oriented
DevSecOps practices but is not a claim of complete
production readiness.
