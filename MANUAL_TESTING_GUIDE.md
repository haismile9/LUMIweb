# 🧪 Product Refactor - Manual Testing Guide

## ✅ Prerequisites

### 1. Start MinIO
```bash
# If using Docker
docker start minio

# Or start MinIO server
minio server /path/to/data --console-address ":9001"
```

**Verify MinIO is running:**
- Console: http://localhost:9001
- Endpoint: http://localhost:9000
- Login: minioadmin / minioadmin

### 2. Create Bucket
```bash
# Access MinIO Console
http://localhost:9001

# Create bucket: "products"
# Set access policy: Public (or use bucket policy)
```

### 3. Start Backend
```bash
cd backend
npm run dev
```

### 4. Get Admin Token
```bash
# Login as admin
POST http://localhost:5000/api/auth/login
Body: {
  "email": "admin@example.com",
  "password": "admin123"
}

# Copy the token from response
```

---

## 📋 Test Cases

### TEST 1: Create Product with Single Image ✅

**Endpoint:** `POST /api/products`

**Headers:**
```
Authorization: Bearer <admin-token>
Content-Type: multipart/form-data
```

**Body (form-data):**
```
title: "Test Product with S3"
description: "Testing MinIO S3 image upload"
status: "ACTIVE"
isFeatured: "true"
images: [select 1 image file - JPG/PNG]
variants: [{"title":"Default","price":"29.99","inventoryQuantity":100}]
```

**Expected Response:**
```json
{
  "message": "Product created successfully",
  "product": {
    "id": "...",
    "title": "Test Product with S3",
    "images": [
      {
        "url": "http://localhost:9000/products/product/xxx.webp",
        "thumbnailUrl": "http://localhost:9000/products/product/xxx-thumb.webp",
        "width": 1200,
        "height": 800,
        "blurhash": "LEHV6nWB2yk8..."
      }
    ]
  }
}
```

**Verify:**
- ✅ Check MinIO Console: http://localhost:9001/browser/products/product/
- ✅ See 2 files: `xxx.webp` (main) and `xxx-thumb.webp` (thumbnail)
- ✅ Open image URL in browser - should display
- ✅ Check console logs: "✅ Image uploaded: product/xxx.webp"

---

### TEST 2: Create Product with Multiple Images ✅

**Body (form-data):**
```
title: "Product with 5 Images"
description: "Testing multiple uploads"
images: [select 5 image files]
variants: [...]
```

**Expected:**
- ✅ All 5 images uploaded to S3
- ✅ 10 files in MinIO (5 main + 5 thumbnails)
- ✅ Product.images array has 5 items
- ✅ Images ordered by position (0-4)

**Verify MinIO:**
```
products/
  product/
    timestamp1-hash1.webp
    timestamp1-hash1-thumb.webp
    timestamp2-hash2.webp
    timestamp2-hash2-thumb.webp
    ... (10 files total)
```

---

### TEST 3: Update Product - Keep Some Images, Add New ✅

**Endpoint:** `PUT /api/products/:id`

**Scenario:** Product has 3 images, want to keep 2, delete 1, add 2 new

**Body (form-data):**
```
title: "Updated Product"
existingImages: [{"id":"img1"},{"id":"img2"}]  // Keep these 2
images: [new-image1.jpg, new-image2.jpg]       // Add 2 new
```

**Expected:**
- ✅ Old image 3 deleted from S3
- ✅ 2 new images uploaded to S3
- ✅ Product now has 4 images total (2 kept + 2 new)
- ✅ Positions: 0, 1 (kept), 2, 3 (new)

**Verify Console Logs:**
```
🗑️  Will delete 1 old images
📤 Uploading 2 new images...
✅ Uploaded 2 images
🗑️  Deleting old images from S3...
✅ Deleted 1 images
✅ Product updated: Updated Product (xxx)
```

---

### TEST 4: Update Product - Replace All Images ✅

**Body (form-data):**
```
existingImages: []  // Empty = delete all
images: [new1.jpg, new2.jpg, new3.jpg]
```

**Expected:**
- ✅ All old images deleted from S3
- ✅ 3 new images uploaded
- ✅ No orphaned files in MinIO

---

### TEST 5: Delete Product (Soft Delete) ✅

**Endpoint:** `DELETE /api/products/:id`

**Expected:**
- ✅ Product status changed to "ARCHIVED"
- ✅ Product still in database
- ✅ Images NOT deleted from S3
- ✅ Response: "Product archived successfully"

**Verify:**
```sql
SELECT status FROM Product WHERE id = '...';
-- Should return: ARCHIVED
```

---

### TEST 6: Delete Product (Hard Delete with S3 Cleanup) ✅

**Endpoint:** `DELETE /api/products/:id?permanent=true`

**Expected:**
- ✅ Product deleted from database
- ✅ ALL product images deleted from S3
- ✅ ALL thumbnails deleted from S3
- ✅ No orphaned files

**Verify Console Logs:**
```
🗑️  Deleting product with 3 images...
✅ Image deleted: product/xxx.webp
✅ Image deleted: product/yyy.webp
✅ Image deleted: product/zzz.webp
✅ Deleted 3/3 images
✅ Product deleted: Test Product (xxx)
```

**Verify MinIO:**
- All product images gone from bucket

---

### TEST 7: Rollback on Create Failure ✅

**Scenario:** Create product with invalid data + images

**Body (form-data):**
```
title: ""  // Empty - will fail validation
description: "Test"
images: [test.jpg]
```

**Expected:**
- ❌ Request fails: "Title và description là bắt buộc"
- ✅ Image uploaded is DELETED (rollback)
- ✅ No orphaned files in S3

**Verify Console Logs:**
```
📤 Uploading 1 images to S3...
✅ Uploaded 1 images
❌ Error creating product: ...
🔄 Rolling back: Deleting uploaded images...
✅ Image deleted: product/xxx.webp
✅ Deleted 1/1 images
```

---

### TEST 8: Rollback on Update Failure ✅

**Scenario:** Update product with invalid ID + new images

**Endpoint:** `PUT /api/products/invalid-id-xxx`

**Body:**
```
images: [new-image.jpg]
```

**Expected:**
- ❌ Request fails: "Product not found"
- ✅ New image is DELETED (rollback)
- ✅ No orphaned files

---

### TEST 9: File Size Limit (10MB) ✅

**Body:**
```
images: [15MB-image.jpg]  // File > 10MB
```

**Expected:**
- ❌ 400 Bad Request
- ✅ Error: "File quá lớn. Kích thước tối đa là 10MB."
- ✅ No upload happened

---

### TEST 10: Invalid File Type ✅

**Body:**
```
images: [document.pdf]
```

**Expected:**
- ❌ 400 Bad Request
- ✅ Error: "Chỉ chấp nhận file ảnh!"
- ✅ No upload happened

---

### TEST 11: Too Many Files (>10) ✅

**Body:**
```
images: [file1.jpg, file2.jpg, ... file11.jpg]  // 11 files
```

**Expected:**
- ❌ 400 Bad Request
- ✅ Error: "Quá nhiều file. Tối đa 10 ảnh."

---

### TEST 12: Image Processing Quality ✅

**Upload a large image (e.g., 3000x2000 px)**

**Verify:**
1. Download main image from S3
   - Should be resized to max 1200x1200 (keeping aspect ratio)
   - Format: WebP
   - Quality: ~85

2. Download thumbnail
   - Size: 300x300 (cropped/covered)
   - Format: WebP
   - Quality: ~70

3. Check blurhash in response
   - Should have value like "LEHV6nWB2yk8..."

---

### TEST 13: Concurrent Product Creation ✅

**Create 5 products simultaneously with images**

```bash
# Use tool like k6, artillery, or Postman Runner
# Run 5 requests in parallel
```

**Expected:**
- ✅ All 5 products created
- ✅ All images uploaded correctly
- ✅ No race conditions
- ✅ Correct image associations

---

### TEST 14: S3 Connection Failure Handling ⚠️

**Scenario:** MinIO down

```bash
# Stop MinIO
docker stop minio

# Try to create product with images
POST /api/products
```

**Expected:**
- ❌ 500 Server Error
- ✅ Clear error message about S3 connection
- ✅ Product NOT created in database
- ✅ Graceful error response

```bash
# Start MinIO again
docker start minio
```

---

## 🔍 Verification Checklist

After each test, verify:

### Database
```sql
-- Check product created
SELECT id, title, status FROM "Product" ORDER BY "createdAt" DESC LIMIT 5;

-- Check images
SELECT id, url, "thumbnailUrl", width, height, blurhash 
FROM "ProductImage" 
WHERE "productId" = 'xxx';

-- Check no orphaned images (images without product)
SELECT * FROM "ProductImage" 
WHERE "productId" NOT IN (SELECT id FROM "Product");
```

### MinIO Console
```
1. Access: http://localhost:9001/browser/products/product/
2. Count files
3. Check file sizes
4. Verify thumbnails exist
5. Open images in browser
```

### Application Logs
```
Look for:
✅ Image uploaded: product/xxx.webp
✅ Product created: ... (id)
✅ Deleted X images
🔄 Rolling back: Deleting uploaded images...
❌ Error messages
```

---

## 📊 Success Criteria

- [x] Automated tests: 6/6 passed
- [ ] Manual Test 1-14: All passed
- [ ] No orphaned files in S3
- [ ] No orphaned records in database
- [ ] Proper error handling
- [ ] Rollback works correctly
- [ ] Images accessible via URL
- [ ] Thumbnails generated
- [ ] Blurhash created
- [ ] File validation works
- [ ] Performance acceptable (<2s for 5 images)

---

## 🐛 Troubleshooting

### Issue: Images not uploading
**Check:**
- MinIO running? `docker ps`
- Bucket exists? Check console
- Correct credentials in .env?
- Network accessible?

### Issue: Images not accessible
**Check:**
- Bucket policy: Set to public or configure CORS
- URL correct? Should be: `http://localhost:9000/products/product/xxx.webp`
- File exists in MinIO?

### Issue: Rollback not working
**Check:**
- Console logs for errors during delete
- S3 permissions
- Filename extraction logic

### Issue: Thumbnails not generated
**Check:**
- Sharp installed? `npm list sharp`
- Console logs for errors
- Original image valid?

---

## 🎯 Next Steps After Testing

1. ✅ All tests pass
2. Update CORS policy for production
3. Add CDN (CloudFront/Cloudflare)
4. Setup Redis caching for product listings
5. Add image optimization pipeline
6. Implement lazy loading on frontend
7. Add image alt text management
8. Setup backup strategy for S3

---

**Status:** 🧪 READY FOR MANUAL TESTING

Use Postman collection: `postman/Product-S3-Upload.postman_collection.json`
