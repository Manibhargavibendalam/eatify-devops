output "cluster_role_arn" {
  description = "IAM role ARN for the EKS control plane"

  value = aws_iam_role.eks_cluster.arn

  depends_on = [
    aws_iam_role_policy_attachment.eks_cluster
  ]
}

output "cluster_role_name" {
  description = "IAM role name for the EKS control plane"
  value       = aws_iam_role.eks_cluster.name
}

output "node_role_arn" {
  description = "IAM role ARN for the EKS worker nodes"

  value = aws_iam_role.eks_node.arn

  depends_on = [
    aws_iam_role_policy_attachment.eks_node
  ]
}

output "node_role_name" {
  description = "IAM role name for the EKS worker nodes"
  value       = aws_iam_role.eks_node.name
}
