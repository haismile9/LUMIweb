# MinIO Multi-Bucket Setup - Complete Summary

## 📦 Overview
LUMIweb eyewear e-commerce platform với MinIO S3-compatible storage, 13 buckets được tổ chức theo chức năng và quyền truy cập.

---

## 🗂️ Bucket Architecture

### Production Buckets (13 Total)

#### Public Buckets (7)
| Bucket | Purpose | Access |
|--------|---------|--------|
| `lumi-products` | Product images, zoom images | Public read |
| `lumi-brands` | Brand logos | Public read |
| `lumi-categories` | Category banners | Public read |
| `lumi-marketing` | Banners, promotions | Public read |
| `lumi-blog` | Blog post images | Public read |
| `lumi-tryon-templates` | Virtual try-on templates | Public read |
| `lumi-reviews` | Approved review photos | Public read |

#### Private Buckets (6)
| Bucket | Purpose | Access |
|--------|---------|--------|
| `lumi-users` | User avatars, profiles | Private |
| `lumi-tryon-results` | Generated try-on results | Private |
| `lumi-reviews-pending` | Review photos awaiting approval | Private (admin only) |
| `lumi-orders` | Delivery proofs, invoices | Private |
| `lumi-admin` | QC photos, internal docs | Private (admin only) |
| `lumi-backups` | Database backups | Private (system only) |

---

## 🔧 Setup & Deployment

### Docker Compose
```bash
cd backend
docker-compose up -d
```

**Services:**
- PostgreSQL (port 5433)
- Redis (port 6379)
- MinIO (API: 9000, Console: 9001)
- MinIO Init (auto-creates buckets)

### MinIO Console
```
URL: http://localhost:9001
Username: minioadmin
Password: minioadmin
```

### Health Check
```bash
npm run minio:health
```

---

## 📁 File Structure

### Configuration Files
```
backend/
├── src/
│   ├── config/
│   │   ├── minio-buckets.js        # 13 bucket definitions
│   │   ├── image-types.js          # 20+ image type configs
│   │   ├── s3.js                   # S3 client setup
│   │   └── upload.js               # Multer middleware
│   ├── services/
│   │   ├── imageService.js         # Multi-bucket upload service (25 methods)
│   │   └── imageService.old.js     # Backup of old service
│   └── scripts/
│       ├── init-minio-buckets.js   # Bucket initialization
│       └── migrate-buckets.js      # Migration script
├── docker-compose.yml              # Full stack deployment
└── package.json                    # Scripts: minio:init, minio:health
```

### Documentation Files
```
backend/
├── MINIO_EYEWEAR_STRUCTURE.md          # Complete architecture
├── MINIO_PRODUCTION_SETUP.md           # Production deployment
├── REVIEW_PHOTOS_API.md                # Review photos API
├── REVIEW_PHOTOS_QUICK_REF.md          # Quick reference
├── REVIEW_PHOTOS_IMPLEMENTATION.md     # Implementation summary
└── postman/
    ├── Review-Photos-Multi-Bucket.postman_collection.json
    └── README.md
```

---

## 🚀 imageService.js Methods (25 Total)

### Product Images
```javascript
uploadProductImage(buffer, name, options)      // Main product photos
uploadProductZoom(buffer, name, options)       // Zoom/detail photos
uploadMultiple(files, type, options)           // Batch upload
```

### Brand & Marketing
```javascript
uploadBrandLogo(buffer, name, options)         // Brand logos
uploadCategoryBanner(buffer, name, options)    // Category banners
uploadMarketingBanner(buffer, name, options)   // Marketing banners
uploadBlogImage(buffer, name, options)         // Blog images
```

### Virtual Try-On
```javascript
uploadTryOnTemplate(buffer, name, options)     // Eyewear templates
uploadUserFace(buffer, name, userId, options)  // User face photos
uploadTryOnResult(buffer, name, userId, opts)  // Generated results
```

### Reviews (Multi-Bucket)
```javascript
uploadReviewPhoto(buffer, name, options)       // → PENDING bucket
approveReviewPhoto(filename)                   // PENDING → PUBLIC
```

### User Content
```javascript
uploadUserAvatar(buffer, name, userId, opts)   // User avatars
```

### Orders & Admin
```javascript
uploadDeliveryProof(buffer, name, orderId)     // Delivery photos
uploadQCPhoto(buffer, name, productId)         // Quality control
```

### Generic Upload
```javascript
uploadByType(buffer, filename, type, options)  // Use predefined configs
```

### Management
```javascript
deleteImage(filename, bucketType)              // Delete single file
deleteMultiple(filenames, bucketType)          // Delete batch
archiveImage(filename, bucketType)             // Move to archive folder
```

---

## 🔐 Security

### Bucket Policies
- **Public buckets**: Read-only access (download only)
- **Private buckets**: Authenticated access only
- **Admin buckets**: Admin role required

### Upload Security
- File type validation (images only)
- Size limits (10MB max)
- Count limits (5-10 files max)
- Authentication required
- Memory storage (no disk writes)

### Versioning
- Enabled on all buckets
- Can rollback changes
- Accidental deletion protection

---

## 📋 Common Workflows

### 1. Product Upload
```javascript
// Upload main image
const result = await imageService.uploadProductImage(buffer, 'product.jpg');

// Upload zoom images
const zooms = await imageService.uploadMultiple(files, 'PRODUCT_ZOOM');

// Store URLs in database
await prisma.product.create({
  data: {
    images: [result.url, ...zooms.map(z => z.url)]
  }
});
```

### 2. Review Photos (Multi-Bucket)
```javascript
// User uploads → PENDING bucket
POST /api/reviews/upload-photos
→ lumi-reviews-pending (private)

// Admin approves → PUBLIC bucket
PATCH /api/reviews/photos/:filename/approve
→ lumi-reviews (public)

// Public access
GET http://localhost:9000/lumi-reviews/2024/01/photo.jpg
```

### 3. Virtual Try-On
```javascript
// Upload template (admin)
await imageService.uploadTryOnTemplate(buffer, 'sunglasses.png');

// User uploads face
await imageService.uploadUserFace(faceBuffer, 'selfie.jpg', userId);

// Generate & save result
await imageService.uploadTryOnResult(resultBuffer, 'result.jpg', userId);
```

---

## 🧪 Testing

### Quick Test
```bash
# 1. Check buckets
npm run minio:health

# 2. Upload test image
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer TOKEN" \
  -F "photos=@test.jpg"

# 3. Verify bucket
docker exec lumi-minio mc ls minio/lumi-reviews-pending/
```

### Postman
Import: `backend/postman/Review-Photos-Multi-Bucket.postman_collection.json`

---

## 📊 Statistics

### Buckets
- **Total**: 13 buckets
- **Public**: 7 buckets
- **Private**: 6 buckets

### Image Service
- **Methods**: 25 total
- **Upload types**: 20+ predefined configs
- **Processing**: Sharp, Blurhash, Thumbnails

### Features
- Multi-bucket support ✅
- Automatic thumbnails ✅
- Blurhash placeholders ✅
- Image optimization ✅
- Folder organization (YYYY/MM) ✅
- Versioning ✅
- Docker deployment ✅

---

## 🎯 Use Cases

### E-commerce (Products)
- Product main images → `lumi-products`
- Zoom/detail images → `lumi-products`
- Brand logos → `lumi-brands`
- Category banners → `lumi-categories`

### Marketing
- Promotional banners → `lumi-marketing`
- Blog post images → `lumi-blog`

### User-Generated Content (UGC)
- Review photos → `lumi-reviews-pending` → `lumi-reviews`
- User avatars → `lumi-users`

### Virtual Try-On (AR)
- Eyewear templates → `lumi-tryon-templates`
- User face photos → `lumi-tryon-results`
- Generated results → `lumi-tryon-results`

### Operations
- Delivery proofs → `lumi-orders`
- QC photos → `lumi-admin`
- Database backups → `lumi-backups`

---

## 🔄 Migration from Old System

### Before (Single Bucket)
```
lumi/
├── products/
├── users/
├── brands/
└── ...
```

### After (Multi-Bucket)
```
lumi-products/      (public)
lumi-users/         (private)
lumi-brands/        (public)
lumi-reviews-pending/ (private)
lumi-reviews/       (public)
...
```

### Migration Script
```bash
npm run migrate:buckets
```

---

## 📖 Documentation Index

### Architecture & Setup
- [MINIO_EYEWEAR_STRUCTURE.md](./MINIO_EYEWEAR_STRUCTURE.md) - Complete architecture
- [MINIO_PRODUCTION_SETUP.md](./MINIO_PRODUCTION_SETUP.md) - Production deployment

### API Documentation
- [REVIEW_PHOTOS_API.md](./REVIEW_PHOTOS_API.md) - Review photos API
- [REVIEW_PHOTOS_QUICK_REF.md](./REVIEW_PHOTOS_QUICK_REF.md) - Quick reference
- [API_ENDPOINTS.md](./API_ENDPOINTS.md) - All API endpoints

### Implementation
- [REVIEW_PHOTOS_IMPLEMENTATION.md](./REVIEW_PHOTOS_IMPLEMENTATION.md) - Implementation summary

### Code Reference
- [imageService.js](./src/services/imageService.js) - Main upload service
- [minio-buckets.js](./src/config/minio-buckets.js) - Bucket config
- [image-types.js](./src/config/image-types.js) - Image configs

### Testing
- [postman/README.md](./postman/README.md) - Postman collections
- [Review-Photos-Multi-Bucket.postman_collection.json](./postman/Review-Photos-Multi-Bucket.postman_collection.json)

---

## 🎉 Status

**Implementation:** ✅ Complete
**Docker:** ✅ Deployed
**Testing:** ✅ Ready
**Documentation:** ✅ Complete
**Production Ready:** ✅ Yes

**Version:** 1.0.0  
**Last Updated:** 2025-01-12
