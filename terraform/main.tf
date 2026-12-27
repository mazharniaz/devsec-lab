terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = "us-east-1"
}

resource "aws_s3_bucket" "data" {
  bucket = "devsec-lab-data-bucket"

  #checkov:skip=CKV_AWS_18:Access logging needs a dedicated log bucket - out of scope for this single-bucket lab
  #checkov:skip=CKV2_AWS_62:Event notifications need an SNS/SQS/Lambda target this lab does not have
  #checkov:skip=CKV_AWS_144:Cross-region replication is a DR feature that doubles storage cost - not needed for a lab
  #checkov:skip=CKV2_AWS_61:Lifecycle configuration is cost/retention management, not a security control
}

# Fix 1 (CKV2_AWS_6): block ALL public access — defence against
# accidentally making the bucket or its objects public.
resource "aws_s3_bucket_public_access_block" "data" {
  bucket                  = aws_s3_bucket.data.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Fix 2 (CKV_AWS_145): encrypt objects at rest using KMS, not just
# the default AES. KMS gives key rotation and access control.
resource "aws_s3_bucket_server_side_encryption_configuration" "data" {
  bucket = aws_s3_bucket.data.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "aws:kms"
    }
  }
}

# Fix 3 (CKV_AWS_21): keep old versions of objects, so an accidental
# overwrite or delete (or ransomware) can be rolled back.
resource "aws_s3_bucket_versioning" "data" {
  bucket = aws_s3_bucket.data.id
  versioning_configuration {
    status = "Enabled"
  }
}