# Eatify Observability and Monitoring

## Overview

Eatify uses Prometheus and Grafana to monitor Kubernetes
infrastructure and backend application performance.

The monitoring stack is deployed using Helm in a dedicated
monitoring namespace.

## Architecture

- Prometheus: Metrics collection and alert evaluation.
- Grafana: Visualization and provisioned dashboards.
- Node Exporter: Node-level infrastructure metrics.
- kube-state-metrics: Kubernetes object state metrics.
- Metrics Server: Kubernetes resource metrics and HPA.
- Backend instrumentation: HTTP, MongoDB and Node.js metrics.
- Config reloader: Automatic Prometheus configuration reload.

## Component Versions

| Component | Version |
|---|---|
| Prometheus Helm chart | 31.0.2 |
| Prometheus | 3.16.0 |
| Grafana Helm chart | 14.7.1 |
| Grafana | 13.3.2 |

## Repository Structure

monitoring/
  prometheus/
    values-local.yaml
    alerting-rules.yaml
    values-alerts.yaml
  grafana/
    values-local.yaml
    values-dashboards.yaml
  dashboards/
    generate-dashboard.py
    generate-application-dashboard.py
    eatify-overview.json
    eatify-application.json
  README.md

## Monitoring Configuration

- Prometheus scrape interval: 30 seconds.
- Alert evaluation interval: 30 seconds.
- Prometheus retention: 2 days.
- Prometheus persistent volume: 2 GiB.
- Grafana persistent volume: 1 GiB.
- Monitoring services use ClusterIP.
- Backend metrics listener uses port 9464.
- Backend metrics are not exposed through public ingress.
- Grafana anonymous authentication is disabled.
- Grafana administrator credentials use a Kubernetes Secret.
- kube-state-metrics Secret collection is disabled.

## Grafana Dashboards

### Kubernetes Observability

UID: eatify-overview

Contains 12 infrastructure monitoring panels covering
pods, deployments, CPU, memory, networking, storage,
container restarts, scrape targets and autoscaling.

### Application Observability

UID: eatify-application

Contains 12 application monitoring panels covering
backend health, MongoDB connectivity, HTTP requests,
throughput, response latency, error rate, process memory,
heap usage, event loop delay, CPU and process uptime.

Both dashboards are automatically provisioned through Helm.

## Alerting Rules

| Alert | Condition | Duration |
|---|---|---|
| BackendDown | Backend scrape unavailable or missing | 1m |
| MongoDBDisconnected | Database connection lost | 1m |
| HighHTTPErrorRate | HTTP 5xx rate above 5% | 2m |
| HighAPILatency | P95 latency above 1 second | 2m |
| BackendHighMemory | Working-set memory above 80% | 3m |
| DeploymentUnavailable | Available replicas below desired | 2m |
| FrequentContainerRestarts | Estimated 3 restarts in 10m | 1m |
| PersistentVolumeNotBound | PVC Pending or Lost | 2m |

HTTP latency and error alerts require a minimum traffic
rate of 0.1 requests per second.

## Failure Recovery Test

Date: December 5, 2026

The backend deployment was temporarily scaled from one
replica to zero in the local Minikube environment.

Observed results:

- Initial alert state: Inactive.
- Pending state observed after approximately 81 seconds.
- Firing state observed after approximately 141 seconds.
- HTTP response during failure: 502.
- Original backend replica count restored successfully.
- Backend readiness and MongoDB connectivity recovered.
- Alert returned to Inactive.
- Both application PVCs remained bound.
- No active alerts remained after recovery.

The BackendDown alert lifecycle was successfully verified.

## Performance Testing

Environment:

- Single-node Minikube cluster.
- Docker driver.
- Minikube container memory limit: 3.5 GiB.
- Local MongoDB with synthetic demonstration data.
- Load generation from the same host.

| Endpoint | Requests | Concurrency | RPS | P95 | P99 | Failed |
|---|---:|---:|---:|---:|---:|---:|
| /api/ | 500 | 5 | 294.87 | 48ms | 70ms | 0 |
| /api/vendor/all-vendors | 2000 | 10 | 85.33 | 241ms | 340ms | 0 |
| /api/vendor/all-vendors | 3000 | 5 | 135.64 | 91ms | 151ms | 0 |

Additional sustained traffic tests:

- 120 paced database-backed requests: all HTTP 200.
- 295 paced database-backed requests: all HTTP 200.
- Observed live throughput: approximately 1.96 req/s.
- Estimated backend P95 latency: approximately 9.88 ms.
- MongoDB remained connected.
- No additional application container restarts observed.

ApacheBench measures end-to-end HTTP latency.
Prometheus measures instrumented backend processing latency.

These results are local benchmarks, not production capacity
guarantees.

## Monitoring Access

Prometheus:

kubectl --context minikube port-forward \
  -n monitoring svc/prometheus-server \
  9090:80 --address 127.0.0.1

Grafana:

kubectl --context minikube port-forward \
  -n monitoring svc/grafana \
  3000:80 --address 127.0.0.1

Local URLs:

- Prometheus: http://127.0.0.1:9090
- Alerts: http://127.0.0.1:9090/alerts
- Targets: http://127.0.0.1:9090/targets
- Grafana: http://127.0.0.1:3000
- Infrastructure: http://127.0.0.1:3000/d/eatify-overview
- Application: http://127.0.0.1:3000/d/eatify-application

## Known Limitations

- Alertmanager notifications are disabled locally.
- Alert thresholds require production workload tuning.
- Only the BackendDown failure lifecycle was tested live.
- Network-level metrics isolation is not yet verified.
- Grafana administrator password rotation requires verification.
- Local monitoring is not highly available.
- Local MongoDB uses synthetic demonstration data.
- Idle request windows can return NaN latency and error rates.
- Missing PVC and missing infrastructure metric alerts
  require additional coverage.

## Reproducing the Monitoring Deployment

Run these commands from the eatify-devops repository root.

These commands are for installation or configuration updates.
Do not repeat them unnecessarily on a healthy deployment.

### Download Pinned Charts

```sh
mkdir -p ~/eatify-helm-charts

helm pull oci://ghcr.io/prometheus-community/charts/prometheus \
  --version 31.0.2 \
  --destination ~/eatify-helm-charts

helm repo add grafana-community \
  https://grafana-community.github.io/helm-charts

helm repo update

helm pull grafana-community/grafana \
  --version 14.7.1 \
  --destination ~/eatify-helm-charts
```

### Prometheus Deployment

```sh
helm upgrade --install prometheus \
  ~/eatify-helm-charts/prometheus-31.0.2.tgz \
  --namespace monitoring \
  --create-namespace \
  --kube-context minikube \
  -f monitoring/prometheus/values-local.yaml \
  -f monitoring/prometheus/values-alerts.yaml \
  --rollback-on-failure \
  --wait --timeout 10m
```

### Grafana Deployment

The grafana-admin Secret must already exist in the
monitoring namespace with admin-user and admin-password keys.

Never commit administrator credentials to Git.

```sh
helm upgrade --install grafana \
  ~/eatify-helm-charts/grafana-14.7.1.tgz \
  --namespace monitoring \
  --kube-context minikube \
  -f monitoring/grafana/values-local.yaml \
  -f monitoring/grafana/values-dashboards.yaml \
  --set-file dashboards.eatify.overview.json=monitoring/dashboards/eatify-overview.json \
  --set-file dashboards.eatify.application.json=monitoring/dashboards/eatify-application.json \
  --rollback-on-failure \
  --wait --timeout 10m
```

### Validate Alerting Rules

```sh
kubectl --context minikube exec \
  -n monitoring deployment/prometheus-server \
  -c prometheus-server \
  -- promtool check rules /etc/config/alerting_rules.yml
```

Expected result: 8 rules found.

Allow time for ConfigMap propagation and automatic
configuration reloading after Helm upgrades.
