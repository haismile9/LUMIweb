# Review Photos - Troubleshooting Guide

## Common Issues & Solutions

### 1. Upload Errors

#### "No photos provided"
**Cause:** Request không có files

**Solution:**
```bash
# Đúng: Dùng -F (form-data)
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer TOKEN" \
  -F "photos=@image.jpg"

# Sai: Dùng -d (JSON)
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer TOKEN" \
  -d '{"photos": "..."}'  # ❌ Sai
```

#### "Maximum 5 photos allowed per review"
**Cause:** Upload quá 5 files

**Solution:**
- Giới hạn: Max 5 files/request
- Upload theo batch nếu có nhiều hơn

#### "File quá lớn. Kích thước tối đa là 10MB"
**Cause:** File > 10MB

**Solution:**
```bash
# Compress image trước khi upload
convert large-image.jpg -quality 85 -resize 1920x1080\> compressed.jpg
```

#### "Chỉ chấp nhận file ảnh!"
**Cause:** Upload file không phải image

**Solution:**
- Allowed: JPG, PNG, WebP, AVIF
- Kiểm tra mimetype: `image/*`

---

### 2. Authentication Errors

#### "Unauthorized" / 401
**Cause:** Thiếu hoặc sai token

**Solution:**
```bash
# 1. Get token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# 2. Copy token từ response
# 3. Dùng token trong request
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -F "photos=@image.jpg"
```

#### "Admin access required" / 403
**Cause:** Endpoint cần admin role

**Solution:**
- Dùng admin token cho:
  - `PATCH /api/reviews/photos/:filename/approve`
  - `DELETE /api/reviews/photos/:filename`

---

### 3. Approval Errors

#### "Photo not found or already deleted"
**Cause:** Filename không tồn tại trong bucket

**Solution:**
```bash
# 1. List files trong pending bucket
docker exec lumi-minio mc ls minio/lumi-reviews-pending/2024/

# 2. Copy exact filename
# 3. Approve với đúng filename
curl -X PATCH http://localhost:3000/api/reviews/photos/review-1234567890-abc123.jpg/approve \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

#### "Failed to approve photo"
**Cause:** Lỗi khi move file giữa buckets

**Solution:**
```bash
# 1. Check buckets tồn tại
npm run minio:health

# 2. Verify file trong pending bucket
docker exec lumi-minio mc ls minio/lumi-reviews-pending/ --recursive

# 3. Check logs
docker logs lumi-minio
```

---

### 4. Bucket Errors

#### "Bucket does not exist"
**Cause:** Bucket chưa được tạo

**Solution:**
```bash
# 1. Initialize buckets
npm run minio:init

# 2. Verify
npm run minio:health

# Output should show:
# ✅ lumi-reviews-pending
# ✅ lumi-reviews
```

#### "Access Denied"
**Cause:** Bucket policy chưa được set

**Solution:**
```bash
# Re-initialize buckets with policies
docker-compose down
docker-compose up -d

# Or manually set policy
docker exec lumi-minio mc anonymous set download minio/lumi-reviews
```

---

### 5. Docker Issues

#### "Connection refused" / MinIO không chạy
**Cause:** MinIO container không running

**Solution:**
```bash
# 1. Check container status
docker ps | grep minio

# 2. Start MinIO
docker-compose up -d minio

# 3. Verify
curl http://localhost:9000/minio/health/live
```

#### "Port already in use"
**Cause:** Port 9000 hoặc 9001 đã được dùng

**Solution:**
```bash
# 1. Find process using port
netstat -ano | findstr :9000

# 2. Kill process hoặc change port trong docker-compose.yml
ports:
  - "9002:9000"  # Change 9000 → 9002
  - "9003:9001"  # Change 9001 → 9003
```

---

### 6. Image Processing Errors

#### "Sharp error" / "Failed to process image"
**Cause:** Image format không support hoặc corrupt

**Solution:**
```bash
# 1. Verify image valid
file image.jpg

# 2. Re-encode với ImageMagick
convert corrupt-image.jpg valid-image.jpg

# 3. Upload valid image
```

#### "Blurhash generation failed"
**Cause:** Sharp không đọc được image

**Solution:**
- Skip blurhash temporarily (optional feature)
- Hoặc re-encode image như trên

---

### 7. Database Issues

#### "Review not found"
**Cause:** ReviewId không tồn tại

**Solution:**
```bash
# 1. List reviews
curl http://localhost:3000/api/reviews/me \
  -H "Authorization: Bearer TOKEN"

# 2. Use correct reviewId
```

#### "Foreign key constraint"
**Cause:** ProductId hoặc UserId không tồn tại

**Solution:**
```bash
# 1. Check product exists
curl http://localhost:3000/api/products/:productId

# 2. Use valid productId trong review
```

---

## Debugging Steps

### 1. Check Backend Logs
```bash
# Backend logs
cd backend
npm run dev

# Look for errors in console
```

### 2. Check Docker Logs
```bash
# MinIO logs
docker logs lumi-minio

# PostgreSQL logs
docker logs lumi-postgres

# Redis logs
docker logs lumi-redis
```

### 3. Check Bucket Contents
```bash
# List files in pending bucket
docker exec lumi-minio mc ls minio/lumi-reviews-pending/ --recursive

# List files in public bucket
docker exec lumi-minio mc ls minio/lumi-reviews/ --recursive

# Get file info
docker exec lumi-minio mc stat minio/lumi-reviews-pending/2024/01/photo.jpg
```

### 4. Test MinIO Connection
```bash
# Health check
curl http://localhost:9000/minio/health/live

# List buckets
docker exec lumi-minio mc ls minio/

# Test upload directly
docker exec lumi-minio mc cp /tmp/test.jpg minio/lumi-reviews-pending/test.jpg
```

### 5. Verify Permissions
```bash
# Check bucket policy
docker exec lumi-minio mc anonymous get minio/lumi-reviews
# Should show: download (public read)

docker exec lumi-minio mc anonymous get minio/lumi-reviews-pending
# Should show: Access Denied (private)
```

---

## Performance Issues

### Slow Upload
**Causes:**
- Large file size
- Slow network
- Heavy image processing

**Solutions:**
```bash
# 1. Compress before upload
convert large.jpg -quality 80 -resize 2000x2000\> optimized.jpg

# 2. Skip thumbnail generation (if needed)
# Edit imageService.js skipThumbnail option

# 3. Batch upload in smaller groups
# Instead of 5 files at once, upload 2-3
```

### Slow Approval
**Causes:**
- Downloading large file from pending bucket
- Re-uploading to public bucket

**Solutions:**
- Already optimized in imageService.approveReviewPhoto()
- Uses streaming to minimize memory

---

## Testing Checklist

### Before Testing
- [ ] Docker containers running (`docker ps`)
- [ ] Buckets initialized (`npm run minio:health`)
- [ ] Backend running (`npm run dev`)
- [ ] User token obtained
- [ ] Admin token obtained

### Upload Test
- [ ] Upload 1 photo
- [ ] Upload 5 photos (max)
- [ ] Upload > 5 photos (should fail)
- [ ] Upload large file > 10MB (should fail)
- [ ] Upload non-image file (should fail)
- [ ] Upload without token (should fail)

### Approval Test
- [ ] Approve valid photo (should succeed)
- [ ] Approve non-existent photo (should fail)
- [ ] Approve with user token (should fail, need admin)
- [ ] Verify photo in public bucket
- [ ] Verify photo deleted from pending bucket

### Delete Test
- [ ] Delete from pending bucket
- [ ] Delete from public bucket
- [ ] Delete non-existent photo (should fail)
- [ ] Delete with user token (should fail, need admin)

---

## Quick Fixes

### Reset Everything
```bash
# 1. Stop all containers
docker-compose down -v

# 2. Remove MinIO data
rm -rf /path/to/minio-data/*

# 3. Restart
docker-compose up -d

# 4. Re-initialize buckets
npm run minio:init
```

### Reset Only Buckets
```bash
# Delete all files in buckets (keep buckets)
docker exec lumi-minio mc rm --recursive --force minio/lumi-reviews-pending/
docker exec lumi-minio mc rm --recursive --force minio/lumi-reviews/
```

### Re-create Single Bucket
```bash
# Delete bucket
docker exec lumi-minio mc rb --force minio/lumi-reviews-pending

# Re-create
docker exec lumi-minio mc mb minio/lumi-reviews-pending

# Set policy
docker exec lumi-minio mc anonymous set none minio/lumi-reviews-pending
```

---

## Support

### Documentation
- [REVIEW_PHOTOS_API.md](./REVIEW_PHOTOS_API.md) - Full API reference
- [REVIEW_PHOTOS_QUICK_REF.md](./REVIEW_PHOTOS_QUICK_REF.md) - Quick commands
- [MINIO_COMPLETE_SUMMARY.md](./MINIO_COMPLETE_SUMMARY.md) - Complete overview

### Logs Location
- Backend: Console output
- MinIO: `docker logs lumi-minio`
- PostgreSQL: `docker logs lumi-postgres`

### MinIO Console
- URL: http://localhost:9001
- Username: minioadmin
- Password: minioadmin

### Health Check
```bash
npm run minio:health
```

---

**Last Updated:** 2025-01-12
