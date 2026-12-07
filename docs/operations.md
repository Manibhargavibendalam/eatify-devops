# Eatify Operations Guide

## Environment

- AWS region: ap-south-1
- EKS cluster: eatify-dev-eks
- Node group: eatify-dev-nodes
- Kubernetes context: eatify-eks
- Application namespace: eatify
- Monitoring namespace: monitoring

## Application Access

Run each port-forward in a separate terminal.

    kubectl --context eatify-eks port-forward -n eatify svc/customer-frontend 19081:80 --address 127.0.0.1

    kubectl --context eatify-eks port-forward -n eatify svc/vendor-dashboard 19082:80 --address 127.0.0.1

    kubectl --context eatify-eks port-forward -n monitoring svc/grafana 3001:80 --address 127.0.0.1

    kubectl --context eatify-eks port-forward -n monitoring svc/prometheus-server 9090:80 --address 127.0.0.1

## Health Verification

    kubectl --context eatify-eks get nodes
    kubectl --context eatify-eks get pods -n eatify
    kubectl --context eatify-eks get hpa -n eatify
    kubectl --context eatify-eks get pods -n monitoring
    helm --kube-context eatify-eks list -A

## Database Backup

Run a cloud backup while the application is available.

    bash disaster-recovery/cloud/backup-all.sh

Backups are stored privately outside the Git repository.

## Stop Worker Nodes

Stop the cloud backup timer before suspending the cluster workloads.

    systemctl --user stop eatify-cloud-backup.timer

    aws eks update-nodegroup-config --cluster-name eatify-dev-eks --nodegroup-name eatify-dev-nodes --scaling-config minSize=0,maxSize=2,desiredSize=0 --region ap-south-1 --profile eatify-eks

This stops application availability and terminates worker instances.

Temporary monitoring data is lost.

The EKS control plane and retained AWS storage can continue incurring charges.

## Resume Worker Nodes

    aws eks update-nodegroup-config --cluster-name eatify-dev-eks --nodegroup-name eatify-dev-nodes --scaling-config minSize=1,maxSize=2,desiredSize=1 --region ap-south-1 --profile eatify-eks

    aws eks wait nodegroup-active --cluster-name eatify-dev-eks --nodegroup-name eatify-dev-nodes --region ap-south-1 --profile eatify-eks

    kubectl --context eatify-eks get nodes
    kubectl --context eatify-eks get pods -n eatify

After confirming backend readiness:

    systemctl --user start eatify-cloud-backup.timer

Restart the application port-forwards.

Do not apply Terraform while the node group is intentionally scaled to zero unless you intend to reconcile its configuration.

## Jenkins Authentication

Temporary AWS session credentials were used for the development demonstration.

Remove expired or unnecessary Jenkins AWS credentials.

A dedicated least-privilege CI identity is required for unattended production deployment.

## Full Infrastructure Teardown

Full teardown is destructive and is separate from worker suspension.

Before teardown:

- Preserve database backups and S3 data.
- Preserve Terraform state securely.
- Capture project implementation evidence.
- Review AWS resources and dependencies.
- Review a Terraform destroy plan before applying it.

Never delete versioned S3 objects or Terraform state blindly.

## Known Cost Considerations

- EKS control plane charges
- EC2 worker instances
- EBS volumes
- Public IPv4 addresses
- ECR image storage
- S3 objects and versions
- CloudWatch logs
- Data transfer

Review actual charges using the AWS Billing console.
