locals {
  name_prefix = "${var.project_name}-${var.environment}"
}

data "aws_availability_zones" "available" {
  state = "available"

  filter {
    name   = "zone-type"
    values = ["availability-zone"]
  }
}

# ========================================
# Networking Module
# ========================================

module "networking" {
  source = "../../modules/networking"

  name_prefix = local.name_prefix

  vpc_cidr = var.vpc_cidr

  assign_public_ip = true

  availability_zones = slice(
    data.aws_availability_zones.available.names,
    0,
    2
  )

  public_subnet_cidrs = [
    "10.20.1.0/24",
    "10.20.2.0/24"
  ]

  private_subnet_cidrs = [
    "10.20.11.0/24",
    "10.20.12.0/24"
  ]
}

# ========================================
# ECR Module
# ========================================

module "ecr" {
  source = "../../modules/ecr"

  name_prefix = local.name_prefix

  repository_names = [
    "backend",
    "customer",
    "vendor"
  ]

  untagged_retention_days = 7
}

# ========================================
# IAM Module
# ========================================

module "iam" {
  source = "../../modules/iam"

  name_prefix = local.name_prefix
}

# ========================================
# EKS Module
# ========================================

module "eks" {
  source = "../../modules/eks"

  name_prefix     = local.name_prefix
  cluster_version = var.eks_cluster_version

  cluster_role_arn = module.iam.cluster_role_arn
  node_role_arn    = module.iam.node_role_arn

  private_subnet_ids = module.networking.private_subnet_ids
  worker_subnet_ids  = module.networking.public_subnet_ids

  public_access_cidrs = var.eks_public_access_cidrs

  instance_types = ["m7i-flex.large"]

  desired_size = 1
  min_size     = 1
  max_size     = 2

  disk_size = 20

  depends_on = [module.networking]
}
