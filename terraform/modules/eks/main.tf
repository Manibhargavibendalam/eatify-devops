# ========================================
# EKS Control Plane
# ========================================

resource "aws_eks_cluster" "main" {
  name                      = "${var.name_prefix}-eks"
  role_arn                  = var.cluster_role_arn
  version                   = var.cluster_version
  enabled_cluster_log_types = ["authenticator"]
  access_config {
    authentication_mode                         = "API"
    bootstrap_cluster_creator_admin_permissions = true
  }

  vpc_config {
    subnet_ids = var.private_subnet_ids

    endpoint_private_access = true
    endpoint_public_access  = true

    public_access_cidrs = var.public_access_cidrs
  }

  upgrade_policy {
    support_type = "STANDARD"
  }

  tags = {
    Name      = "${var.name_prefix}-eks"
    Component = "eks-control-plane"
  }
}

# ========================================
# EKS Managed Node Group
# ========================================

resource "aws_eks_node_group" "main" {
  cluster_name    = aws_eks_cluster.main.name
  node_group_name = "${var.name_prefix}-nodes"

  node_role_arn = var.node_role_arn
  subnet_ids    = var.worker_subnet_ids

  version = var.cluster_version

  instance_types = var.instance_types
  capacity_type  = "ON_DEMAND"
  ami_type       = "AL2023_x86_64_STANDARD"

  launch_template {
    id      = aws_launch_template.worker.id
    version = tostring(aws_launch_template.worker.latest_version)
  }

  scaling_config {
    desired_size = var.desired_size
    min_size     = var.min_size
    max_size     = var.max_size
  }

  update_config {
    max_unavailable = 1
  }

  labels = {
    project     = "eatify"
    environment = "dev"
    workload    = "application"
  }

  tags = {
    Name      = "${var.name_prefix}-nodes"
    Component = "eks-worker-node"
  }
}
