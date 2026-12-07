# ========================================
# Backend Pod Identity Configuration
# ========================================

locals {
  backend_namespace       = "eatify"
  backend_service_account = "eatify-backend"
}

# ========================================
# Pod Identity Trust Policy
# ========================================

data "aws_iam_policy_document" "backend_pod_trust" {
  statement {
    effect = "Allow"

    actions = [
      "sts:AssumeRole",
      "sts:TagSession"
    ]

    principals {
      type        = "Service"
      identifiers = ["pods.eks.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:RequestTag/kubernetes-namespace"
      values   = [local.backend_namespace]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:RequestTag/kubernetes-service-account"
      values   = [local.backend_service_account]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:RequestTag/eks-cluster-name"
      values   = [module.eks.cluster_name]
    }
  }
}

# ========================================
# Dedicated Backend IAM Role
# ========================================

resource "aws_iam_role" "backend_pod" {
  name = "${local.name_prefix}-backend-pod-role"

  assume_role_policy = data.aws_iam_policy_document.backend_pod_trust.json

  tags = {
    Name      = "${local.name_prefix}-backend-pod-role"
    Component = "backend-workload"
  }
}

# ========================================
# Restricted S3 Permissions
# ========================================

data "aws_iam_policy_document" "backend_s3" {
  statement {
    sid     = "ListApplicationUploadBucket"
    effect  = "Allow"
    actions = ["s3:ListBucket"]

    resources = [
      module.storage.bucket_arn
    ]
  }

  statement {
    sid    = "ManageUploadObjects"
    effect = "Allow"

    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:DeleteObject"
    ]

    resources = [
      "${module.storage.bucket_arn}/uploads/*"
    ]
  }
}

resource "aws_iam_role_policy" "backend_s3" {
  name = "${local.name_prefix}-backend-s3-access"

  role   = aws_iam_role.backend_pod.id
  policy = data.aws_iam_policy_document.backend_s3.json
}

# ========================================
# EKS Pod Identity Agent
# ========================================

resource "aws_eks_addon" "pod_identity_agent" {
  cluster_name = module.eks.cluster_name

  addon_name    = "eks-pod-identity-agent"
  addon_version = "v1.4.1-eksbuild.3"

  depends_on = [module.eks]

  tags = {
    Component = "pod-identity-agent"
  }
}

# ========================================
# Backend Pod Identity Association
# ========================================

resource "aws_eks_pod_identity_association" "backend" {
  cluster_name = module.eks.cluster_name

  namespace       = local.backend_namespace
  service_account = local.backend_service_account
  role_arn        = aws_iam_role.backend_pod.arn

  depends_on = [
    aws_eks_addon.pod_identity_agent,
    aws_iam_role_policy.backend_s3
  ]

  tags = {
    Component = "backend-pod-identity"
  }
}

# ========================================
# Outputs
# ========================================

output "backend_pod_role_arn" {
  description = "IAM role ARN for the backend workload"
  value       = aws_iam_role.backend_pod.arn
}

output "backend_service_account" {
  description = "Backend Kubernetes service account"
  value       = local.backend_service_account
}

output "backend_pod_identity_association_id" {
  description = "Backend EKS Pod Identity association ID"
  value       = aws_eks_pod_identity_association.backend.association_id
}
