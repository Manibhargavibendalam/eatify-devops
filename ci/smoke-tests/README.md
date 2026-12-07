# Eatify Cloud Application Smoke Tests

## Verified Results

- Authenticated application checks: 30/30 passed
- Vendor registration and JWT authentication
- Restaurant and product creation
- Authenticated multipart image uploads
- MongoDB relationship verification
- AWS S3 image persistence
- AES256 encryption and object versioning
- Customer and vendor HTTP image retrieval
- SHA256 image integrity verification
- Unauthorized and invalid JWT rejection

## Cleanup Results

All dedicated smoke test resources were removed.

Final database counts:
- Vendors: 23
- Firms: 19
- Products: 88
- Orders: 17

Final S3 inventory:
- Objects: 99
- Storage bytes: 23794928

Both frontend readiness checks passed after cleanup.

## Execution Requirements

- Python 3
- requests
- Customer port-forward on port 19081
- Vendor port-forward on port 19082
- Synthetic test image in the private smoke-test directory

Run only against an authorized development environment.

The test creates temporary database records and S3
objects. Controlled cleanup is required afterward.

Reports are stored outside the Git repository.

## Limitations

- Browser-level business workflow testing is separate.
- Cross-owner authorization testing remains pending.
- Cleanup requires explicit resource identity validation.
- Ten unavailable legacy images remain documented.
