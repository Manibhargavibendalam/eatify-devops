variable "name_prefix" {
  description = "Prefix for ECR repository names"
  type        = string
}

variable "repository_names" {
  description = "Application container repository names"
  type        = set(string)
}

variable "untagged_retention_days" {
  description = "Number of days to retain untagged images"
  type        = number
  default     = 7

  validation {
    condition     = var.untagged_retention_days >= 1
    error_message = "Retention must be at least one day."
  }
}
