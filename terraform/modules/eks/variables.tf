variable "name_prefix" {
  description = "Prefix for EKS resource names"
  type        = string
}

variable "cluster_version" {
  description = "Supported Kubernetes version"
  type        = string
}

variable "cluster_role_arn" {
  description = "IAM role ARN for the EKS control plane"
  type        = string
}

variable "node_role_arn" {
  description = "IAM role ARN for EKS worker nodes"
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnets for EKS control plane interfaces"
  type        = list(string)
}

variable "worker_subnet_ids" {
  description = "Subnets used by EKS managed worker nodes"
  type        = list(string)
}

variable "public_access_cidrs" {
  description = "Allowed CIDRs for public EKS API access"
  type        = list(string)

  validation {
    condition = (
      length(var.public_access_cidrs) > 0 &&
      !contains(var.public_access_cidrs, "0.0.0.0/0") &&
      !contains(var.public_access_cidrs, "::/0") &&
      alltrue([
        for cidr in var.public_access_cidrs :
        can(cidrhost(cidr, 0))
      ])
    )
    error_message = "Provide valid restricted CIDRs for EKS API access."
  }
}

variable "instance_types" {
  description = "EC2 instance types for worker nodes"
  type        = list(string)
  default     = ["m7i-flex.large"]
}

variable "desired_size" {
  description = "Desired number of worker nodes"
  type        = number
  default     = 1
}

variable "min_size" {
  description = "Minimum number of worker nodes"
  type        = number
  default     = 1
}

variable "max_size" {
  description = "Maximum number of worker nodes"
  type        = number
  default     = 2
}

variable "disk_size" {
  description = "Worker node root disk size in GiB"
  type        = number
  default     = 20
}
