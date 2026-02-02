# Review Photos - Quick Reference

## 🚀 Quick Start

### 1. Upload Photos (User)
```bash
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer USER_TOKEN" \
  -F "photos=@photo1.jpg" \
  -F "photos=@photo2.jpg"
```

### 2. Approve Photo (Admin)
```bash
curl -X PATCH http://localhost:3000/api/reviews/photos/FILENAME.jpg/approve \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

### 3. Delete Photo (Admin)
```bash
# From pending bucket
curl -X DELETE "http://localhost:3000/api/reviews/photos/FILENAME.jpg?bucket=pending" \
  -H "Authorization: Bearer ADMIN_TOKEN"

# From public bucket
curl -X DELETE "http://localhost:3000/api/reviews/photos/FILENAME.jpg?bucket=public" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

---

## 📋 Endpoints Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/reviews/upload-photos` | User | Upload review photos (max 5) |
| `PATCH` | `/api/reviews/photos/:filename/approve` | Admin | Approve photo (pending → public) |
| `DELETE` | `/api/reviews/photos/:filename?bucket=pending` | Admin | Delete photo from pending |
| `DELETE` | `/api/reviews/photos/:filename?bucket=public` | Admin | Delete photo from public |

---

## 🗂️ Bucket Structure

```
lumi-reviews-pending/ (PRIVATE)
└── 2024/
    └── 01/
        ├── review-1234567890-abc123.jpg
        └── thumbs/
            └── review-1234567890-abc123-thumb.jpg

lumi-reviews/ (PUBLIC)
└── 2024/
    └── 01/
        ├── review-1234567890-abc123.jpg (approved)
        └── thumbs/
            └── review-1234567890-abc123-thumb.jpg
```

---

## 🔄 Workflow

```
1. User uploads → lumi-reviews-pending (private)
              ↓
2. Admin approves → Copy to lumi-reviews (public)
              ↓
3. Delete from pending
              ↓
4. Public can access via CDN
```

---

## 📦 Response Formats

### Upload Response
```json
{
  "message": "Uploaded 3 photo(s). Awaiting moderation before publishing.",
  "photos": [
    {
      "filename": "review-1234567890-abc123.jpg",
      "url": null,
      "thumbnailUrl": "/reviews-pending/2024/01/thumbs/...",
      "width": 1920,
      "height": 1080,
      "size": 245678,
      "blurhash": "LEHV6nWB2yk8pyo0adR*.7kCMdnj",
      "status": "PENDING"
    }
  ],
  "pending": true
}
```

### Approve Response
```json
{
  "message": "Review photo approved and published",
  "photo": {
    "filename": "review-1234567890-abc123.jpg",
    "url": "/reviews/2024/01/review-1234567890-abc123.jpg",
    "bucket": "lumi-reviews",
    "publicUrl": "http://localhost:9000/lumi-reviews/2024/01/review-1234567890-abc123.jpg"
  }
}
```

---

## 🛡️ Validation Rules

- **Max files**: 5 per request
- **Max size**: 10MB per file
- **Allowed types**: JPG, PNG, WebP, AVIF
- **Auth**: Required for upload
- **Admin**: Required for approve/delete

---

## ⚡ Testing

### Local Test
```bash
# 1. Start backend
cd backend
npm run dev

# 2. Upload test photo
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "photos=@test.jpg"

# 3. Check pending bucket
docker exec lumi-minio mc ls minio/lumi-reviews-pending/2024/

# 4. Approve photo (get filename from step 2)
curl -X PATCH http://localhost:3000/api/reviews/photos/review-XXXXX.jpg/approve \
  -H "Authorization: Bearer ADMIN_TOKEN"

# 5. Check public bucket
docker exec lumi-minio mc ls minio/lumi-reviews/2024/
```

### Postman
Import: `backend/postman/Review-Photos-Multi-Bucket.postman_collection.json`

---

## 🐛 Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `No photos provided` | Empty request | Add files to form-data |
| `Maximum 5 photos allowed` | Too many files | Limit to 5 photos |
| `File too large` | File > 10MB | Compress or resize |
| `Only image files allowed` | Wrong file type | Use JPG/PNG/WebP |
| `Photo not found` | Invalid filename | Check filename in bucket |

---

## 📚 Related Files

- **API Docs**: [REVIEW_PHOTOS_API.md](./REVIEW_PHOTOS_API.md)
- **Controllers**: [reviewsControllers.js](./src/controllers/reviewsControllers.js)
- **Routes**: [reviewsRouters.js](./src/routes/reviewsRouters.js)
- **Service**: [imageService.js](./src/services/imageService.js)
- **Buckets**: [minio-buckets.js](./src/config/minio-buckets.js)
- **Postman**: [Review-Photos-Multi-Bucket.postman_collection.json](./postman/Review-Photos-Multi-Bucket.postman_collection.json)
