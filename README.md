# Eatify - AWS EKS DevOps Deployment

A production-oriented DevOps implementation of a MERN-based food delivery platform using AWS, Terraform, Docker, Kubernetes, Helm and Jenkins.

## Project Overview

Eatify consists of three independently containerized services:

- Customer frontend
- Restaurant vendor dashboard
- Node.js backend

The project demonstrates automated infrastructure provisioning, container orchestration, CI/CD, security, monitoring, autoscaling, cloud storage and disaster recovery.

## Technology Stack

| Category | Technologies |
|---|---|
| Cloud | AWS EKS, EC2, ECR, S3, VPC |
| Infrastructure as Code | Terraform |
| Containers | Docker, Docker Compose |
| Orchestration | Kubernetes, Minikube, Helm |
| CI/CD | Jenkins, GitHub |
| Security | Gitleaks, Trivy, RBAC, EKS Pod Identity |
| Monitoring | Prometheus, Grafana |
| Autoscaling | Metrics Server, HPA |
| Database | MongoDB |
| Automation | Bash, Python, systemd |

## Architecture

![Eatify Architecture](docs/architecture.svg)

## Implemented Features

### Infrastructure

- Terraform-managed AWS infrastructure
- VPC and subnet provisioning
- EKS managed node group
- Independent ECR image repositories
- Kubernetes namespaces and service discovery

### Containerization

- Multi-stage Docker builds
- Independent application containers
- Docker Compose local deployment
- Nginx reverse proxy
- Liveness and readiness probes

### CI/CD

- Automated Jenkins pipeline
- Application testing and quality checks
- Gitleaks secret scanning
- Trivy container vulnerability scanning
- Docker image building and versioning
- Amazon ECR image publishing
- Helm-based EKS deployment
- Automated deployment verification
- Rollback on deployment failure

### Security

- Kubernetes RBAC
- Kubernetes Secrets
- EKS Pod Identity
- Private Amazon S3 storage
- AES256 server-side encryption
- JWT signing secret rotation
- Grafana administrator credential rotation

### Monitoring and Autoscaling

- Prometheus metrics collection
- Grafana application dashboards
- Application alerting rules
- Kubernetes resource monitoring
- Metrics Server
- Horizontal Pod Autoscaler
- Verified scale-up and scale-down

### Storage and Disaster Recovery

- Amazon S3 image storage
- S3 object versioning
- Deleted object recovery
- MongoDB backup and restoration
- Database content integrity verification
- Automated backup scheduling
- Backup retention management
- Resumable legacy image migration
- SHA256 integrity verification

## Verified Results

| Verification | Result |
|---|---|
| Authenticated application smoke tests | 30/30 passed |
| Available legacy images migrated | 97/97 |
| Frontend image integrity checks | 194/194 passed |
| Database restore integrity | 147 documents verified |
| Authenticated S3 uploads | 2/2 passed |
| Application deployments | 3/3 healthy |
| HPA autoscaling | Scale-up and scale-down verified |
| Jenkins AWS deployment | Successful |
| Deployment rollback | Demonstrated |
| Git secret scanning | No leaks detected |
| Test resource cleanup | Original inventory restored |

## Repository Structure

    eatify-devops/
    ├── backend/
    ├── customer-frontend/
    ├── vendor-dashboard/
    ├── ci/
    ├── disaster-recovery/
    ├── docs/
    ├── helm/
    ├── k8s/
    ├── monitoring/
    ├── security/
    ├── terraform/
    ├── Jenkinsfile
    └── compose.yaml

## Application Access

The AWS development deployment is accessed using Kubernetes port forwarding.

| Application | Local URL |
|---|---|
| Customer frontend | http://127.0.0.1:19081 |
| Vendor dashboard | http://127.0.0.1:19082 |
| Grafana | http://127.0.0.1:3001 |
| Prometheus | http://127.0.0.1:9090 |

See docs/operations.md for operational commands.

## Known Limitations

This project is a production-oriented development and demonstration environment, not a fully hardened production service.

- AWS Load Balancer Controller provisioning was blocked by IAM permissions.
- Public ALB ingress and HTTPS are not implemented.
- Centralized CloudWatch logging was restricted by IAM permissions.
- Loki and Alloy were attempted but deferred.
- Monitoring storage is temporary.
- External alert notification delivery is not configured.
- The cluster uses one worker node.
- Node-level automatic scaling is not configured.
- Jenkins AWS authentication uses temporary credentials.
- Ten original legacy images could not be recovered.
- Database backups depend on the local machine and AWS connectivity.
- Application deletion controllers require further improvement.
- Full browser, payment and cross-owner authorization testing remain outside the verified scope.

## Future Improvements

- Public HTTPS ingress
- Dedicated CI/CD IAM identity
- External Secrets Operator
- Centralized logging
- Persistent monitoring storage
- Cluster Autoscaler
- Multi-node high availability

## Security Notice

Never commit credentials, Kubernetes secret values, private backups or Terraform state files.
