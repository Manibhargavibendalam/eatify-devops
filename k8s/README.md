# Eatify Kubernetes Deployment

## Supported deployment mechanism

The Helm chart under `helm/eatify/` is the authoritative
application deployment configuration.

For local deployments, use:

    helm/eatify/values-local.yaml

Jenkins supplies unique image tags during automated deployments.

## Directory responsibilities

| Location | Purpose |
|---|---|
| helm/eatify | Application workloads and Services |
| k8s/local-mongodb | Local MongoDB StatefulSet |
| k8s/network-policies/local | Local network isolation |
| k8s/rbac | Jenkins namespace-scoped permissions |
| k8s/backend-pvc.yaml | Existing uploads storage |
| k8s/namespace.yaml | Application namespace |

## Legacy manifests

The original application Deployment, Service, ConfigMap,
Ingress and HPA manifests in this directory are retained
as historical learning references.

They predate the current container security configuration.

Do not run `kubectl apply -f k8s/` against the active release.

Applying legacy manifests over Helm-managed resources may
cause configuration drift and field ownership conflicts.

## Current application ports

| Component | Container port | Service port |
|---|---:|---:|
| Backend | 4000 | 4000 |
| Customer frontend | 8080 | 80 |
| Vendor dashboard | 8080 | 80 |
| MongoDB | 27017 | 27017 |
| Backend metrics | 9464 | Not publicly exposed |

## Local NetworkPolicies

Apply these only to the prepared local Minikube environment:

    kubectl --context minikube apply \
      -f k8s/network-policies/local/

These policies assume the current Traefik and Prometheus labels.

AWS EKS requires environment-specific network policies.

## Storage requirements

Never delete application PVCs during routine deployment.

The hardened MongoDB manifest assumes a prepared data directory
owned by UID 999, with writable temporary volumes.

Fresh-volume provisioning must be validated separately.

See `disaster-recovery/README.md` for backup and restore procedures.
