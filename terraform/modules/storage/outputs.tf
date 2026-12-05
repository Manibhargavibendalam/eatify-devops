output "bucket_name" {
  description = "Eatify uploads S3 bucket name"
  value       = aws_s3_bucket.uploads.id
}

output "bucket_arn" {
  description = "Eatify uploads S3 bucket ARN"
  value       = aws_s3_bucket.uploads.arn
}

output "bucket_regional_domain_name" {
  description = "Regional S3 bucket domain name"
  value       = aws_s3_bucket.uploads.bucket_regional_domain_name
}
