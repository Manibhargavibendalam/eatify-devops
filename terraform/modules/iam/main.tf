# ----------------------------------------
# EKS Cluster Trust Policy
# ----------------------------------------

data "aws_iam_policy_document" "eks_cluster_trust" {
  statement {
    effect = "Allow"

    actions = [
      "sts:AssumeRole"
    ]

    principals {
      type = "Service"

      identifiers = [
        "eks.amazonaws.com"
      ]
    }
  }
}

# ----------------------------------------
# EKS Cluster IAM Role
# ----------------------------------------

resource "aws_iam_role" "eks_cluster" {
  name = "${var.name_prefix}-eks-cluster-role"

  assume_role_policy = data.aws_iam_policy_document.eks_cluster_trust.json

  tags = {
    Name      = "${var.name_prefix}-eks-cluster-role"
    Component = "eks-control-plane"
  }
}

# ----------------------------------------
# EKS Cluster Policy Attachment
# ----------------------------------------

resource "aws_iam_role_policy_attachment" "eks_cluster" {
  role = aws_iam_role.eks_cluster.name

  policy_arn = "arn:aws:iam::aws:policy/AmazonEKSClusterPolicy"
}

# ----------------------------------------
# EC2 Worker Node Trust Policy
# ----------------------------------------

data "aws_iam_policy_document" "eks_node_trust" {
  statement {
    effect = "Allow"

    actions = [
      "sts:AssumeRole"
    ]

    principals {
      type = "Service"

      identifiers = [
        "ec2.amazonaws.com"
      ]
    }
  }
}

# ----------------------------------------
# EKS Worker Node IAM Role
# ----------------------------------------

resource "aws_iam_role" "eks_node" {
  name = "${var.name_prefix}-eks-node-role"

  assume_role_policy = data.aws_iam_policy_document.eks_node_trust.json

  tags = {
    Name      = "${var.name_prefix}-eks-node-role"
    Component = "eks-worker-node"
  }
}

# ----------------------------------------
# Worker Node Policies
# ----------------------------------------

locals {
  node_policy_arns = {
    worker_node = "arn:aws:iam::aws:policy/AmazonEKSWorkerNodePolicy"

    ecr_pull = "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryPullOnly"

    vpc_cni = "arn:aws:iam::aws:policy/AmazonEKS_CNI_Policy"
  }
}

# ----------------------------------------
# Worker Node Policy Attachments
# ----------------------------------------

resource "aws_iam_role_policy_attachment" "eks_node" {
  for_each = local.node_policy_arns

  role       = aws_iam_role.eks_node.name
  policy_arn = each.value
}
