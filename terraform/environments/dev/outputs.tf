output "project_name" {
  description = "Eatify project name"
  value       = var.project_name
}

output "aws_region" {
  description = "Selected AWS region"
  value       = var.aws_region
}

output "environment" {
  description = "Deployment environment"
  value       = var.environment
}

output "name_prefix" {
  description = "Infrastructure naming prefix"
  value       = local.name_prefix
}

output "vpc_id" {
  description = "Eatify VPC ID"
  value       = module.networking.vpc_id
}

output "public_subnet_ids" {
  description = "Eatify public subnet IDs"
  value       = module.networking.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Eatify private subnet IDs"
  value       = module.networking.private_subnet_ids
}

output "availability_zones" {
  description = "Selected Availability Zones"
  value = slice(
    data.aws_availability_zones.available.names,
    0,
    2
  )
}

output "ecr_repository_urls" {
  description = "Eatify container image repository URLs"
  value       = module.ecr.repository_urls
}

output "ecr_repository_arns" {
  description = "Eatify ECR repository ARNs"
  value       = module.ecr.repository_arns
}

output "ecr_repository_names" {
  description = "Eatify ECR repository names"
  value       = module.ecr.repository_names
}

output "eks_cluster_role_arn" {
  description = "EKS control plane IAM role ARN"
  value       = module.iam.cluster_role_arn
}

output "eks_node_role_arn" {
  description = "EKS worker node IAM role ARN"
  value       = module.iam.node_role_arn
}

output "eks_cluster_name" {
  description = "Eatify EKS cluster name"
  value       = module.eks.cluster_name
}

output "eks_cluster_endpoint" {
  description = "Eatify EKS API endpoint"
  value       = module.eks.cluster_endpoint
}

output "eks_cluster_version" {
  description = "Eatify Kubernetes version"
  value       = module.eks.cluster_version
}

output "eks_cluster_security_group_id" {
  description = "EKS cluster security group"
  value       = module.eks.cluster_security_group_id
}

output "eks_node_group_name" {
  description = "Eatify managed node group"
  value       = module.eks.node_group_name
}
