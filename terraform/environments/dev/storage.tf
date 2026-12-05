data "aws_caller_identity" "current" {}

module "storage" {
  source = "../../modules/storage"

  name_prefix = local.name_prefix

  bucket_name = "${local.name_prefix}-uploads-${data.aws_caller_identity.current.account_id}-${var.aws_region}"
}

output "uploads_bucket_name" {
  description = "S3 bucket used for Eatify uploads"
  value       = module.storage.bucket_name
}

output "uploads_bucket_arn" {
  description = "Eatify uploads bucket ARN"
  value       = module.storage.bucket_arn
}

output "uploads_bucket_domain" {
  description = "Eatify S3 regional domain"
  value       = module.storage.bucket_regional_domain_name
}
