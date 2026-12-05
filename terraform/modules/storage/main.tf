# ========================================
# S3 Upload Bucket
# ========================================

resource "aws_s3_bucket" "uploads" {
  bucket = var.bucket_name

  force_destroy = false

  tags = {
    Name      = "${var.name_prefix}-uploads"
    Component = "application-storage"
  }
}

# ========================================
# Block Public Access
# ========================================

resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ========================================
# Object Ownership
# ========================================

resource "aws_s3_bucket_ownership_controls" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

# ========================================
# Bucket Versioning
# ========================================

resource "aws_s3_bucket_versioning" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  versioning_configuration {
    status = "Enabled"
  }
}

# ========================================
# Server-Side Encryption
# ========================================

resource "aws_s3_bucket_server_side_encryption_configuration" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# ========================================
# Lifecycle Configuration
# ========================================

resource "aws_s3_bucket_lifecycle_configuration" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  depends_on = [
    aws_s3_bucket_versioning.uploads
  ]

  rule {
    id     = "abort-incomplete-uploads"
    status = "Enabled"

    filter {}

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}
