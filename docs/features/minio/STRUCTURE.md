# MinIO Storage Structure for Eyewear E-commerce

## 📦 Bucket Overview

### Public Buckets (7 buckets)
| Bucket | Description | Size Limit | Lifecycle |
|--------|-------------|------------|-----------|
| `lumi-products` | Product photos, zoom, variants, videos | 10MB/image | Temp: 1 day, Archive: 90 days |
| `lumi-brands` | Brand logos (Ray-Ban, Oakley, etc) | 2MB | - |
| `lumi-categories` | Category banners, lookbooks | 5MB | - |
| `lumi-marketing` | Homepage sliders, promotions, email templates | 5MB | Temp: 7 days |
| `lumi-blog` | Blog articles, infographics, guides | 5MB | - |
| `lumi-tryon-templates` | AR/3D models for virtual try-on | 20MB | - |
| `lumi-reviews` | Approved customer review photos | 5MB | - |

### Private Buckets (6 buckets)
| Bucket | Description | Versioning | Lifecycle |
|--------|-------------|------------|-----------|
| `lumi-users` | User avatars, face photos for try-on | ✅ | Temp faces: 30 days |
| `lumi-tryon-results` | Virtual try-on rendered results | ✅ | Auto-delete: 7 days |
| `lumi-reviews-pending` | Review photos awaiting moderation | ❌ | Delete unapproved: 30 days |
| `lumi-orders` | Delivery proofs, receipts, invoices | ✅ | - |
| `lumi-admin` | Inventory, QC photos, import docs | ✅ | - |
| `lumi-backups` | Database & file backups | ✅ | - |

**Total: 13 buckets**

---

## 📁 Detailed Bucket Structure

### 1. Products Bucket (`lumi-products`)
```
lumi-products/
├── products/
│   ├── {timestamp}-{hash}.webp           # Main product image
│   ├── thumbnails/{timestamp}-{hash}.webp
│   └── ...
├── products/zoom/
│   └── {timestamp}-{hash}.webp           # High-res zoom (3000x3000)
├── products/variants/
│   └── color-{variant-id}.webp           # Color/style variants
├── products/videos/
│   ├── demo-{product-id}.mp4             # Product demo videos
│   └── thumbnail-{product-id}.webp       # Video thumbnails
├── temp/                                  # Auto-deleted after 24h
│   └── preview-{uuid}.webp
└── archived/                              # Old/deleted products
    └── {timestamp}-archived.webp
```

**Image Specs:**
- Main: 1600x1600, quality 90%, WebP
- Zoom: 3000x3000, quality 95%, WebP (for detail inspection)
- Variants: 1200x1200, quality 85%, WebP
- Videos: MP4, max 50MB

---

### 2. Brands Bucket (`lumi-brands`)
```
lumi-brands/
├── logos/
│   ├── rayban.webp
│   ├── oakley.webp
│   ├── gucci.webp
│   └── prada.webp
└── banners/
    ├── rayban-campaign-2026.webp         # Brand campaign banners
    └── thumbnails/...
```

**Image Specs:**
- Logos: 400x400, PNG/WebP with transparency
- Banners: 1920x600, quality 85%, WebP

---

### 3. Categories Bucket (`lumi-categories`)
```
lumi-categories/
├── categories/
│   ├── sunglasses.webp
│   ├── prescription-glasses.webp
│   └── contact-lenses.webp
├── banners/
│   ├── category-sunglasses-banner.webp   # Category page headers
│   └── ...
├── lookbooks/
│   ├── summer-2026/
│   │   ├── look-01.webp
│   │   └── look-02.webp
│   └── winter-2026/
└── collections/
    └── new-arrivals.webp
```

**Image Specs:**
- Category images: 800x600, quality 85%
- Banners: 1920x500, quality 85%
- Lookbooks: 1200x1600, quality 85%

---

### 4. Marketing Bucket (`lumi-marketing`)
```
lumi-marketing/
├── homepage/
│   ├── slider-hero-01.webp               # Homepage hero sliders
│   ├── slider-hero-02.webp
│   └── thumbnails/...
├── promotions/
│   ├── flash-sale-20260127.webp          # Flash sale banners
│   ├── deal-of-the-day.webp
│   └── ...
├── email-templates/
│   ├── welcome-email.webp
│   ├── abandoned-cart.webp
│   └── order-confirmation.webp
├── social-media/
│   ├── facebook-og-image.webp            # Social sharing thumbnails
│   ├── twitter-card.webp
│   └── instagram-post.webp
└── seasonal/
    ├── new-year-2026.webp
    └── summer-sale.webp
```

**Image Specs:**
- Homepage sliders: 1920x800, quality 85%
- Promotions: 1200x600, quality 80%
- Email templates: 600x800, quality 80%
- Social thumbnails: 1200x630, quality 85%

**Lifecycle:** Temp files deleted after 7 days (expired campaigns)

---

### 5. Blog Bucket (`lumi-blog`)
```
lumi-blog/
├── articles/
│   ├── how-to-choose-glasses-for-face-shape.webp
│   ├── thumbnails/...
│   └── ...
├── infographics/
│   ├── eyewear-trends-2026.webp
│   └── face-shape-guide.webp
├── guides/
│   ├── prescription-glasses-guide/
│   │   ├── step-01.webp
│   │   └── step-02.webp
│   └── ...
└── lookbooks/
    └── seasonal-styles-spring-2026.webp
```

**Image Specs:**
- Articles: 1200x800, quality 85%
- Infographics: 1000x3000, quality 90%
- Guides: 1200x800, quality 85%

---

### 6. Try-On Templates Bucket (`lumi-tryon-templates`)
```
lumi-tryon-templates/
├── 2d-models/
│   ├── glasses-{product-id}-front.webp   # 2D overlay images
│   ├── glasses-{product-id}-side.webp
│   └── ...
├── 3d-models/
│   ├── glasses-{product-id}.glb          # 3D AR models
│   ├── glasses-{product-id}.VNDz         # iOS AR
│   └── ...
└── face-masks/
    ├── face-detection-landmarks.json
    └── ar-template.glb
```

**File Specs:**
- 2D models: 1000x400, quality 95%, PNG with transparency
- 3D models: GLB/VNDZ, max 20MB
- No resize for 3D models

---

### 7. Reviews (Public) Bucket (`lumi-reviews`)
```
lumi-reviews/
├── customer-photos/
│   ├── user-{user-id}-{product-id}.webp  # Approved review photos
│   ├── ...
│   └── ...
└── thumbnails/
    └── ...
```

**Image Specs:**
- Photos: 1200x1200, quality 85%
- Thumbnails: 300x300, quality 70%

---

### 8. Users Bucket (Private) (`lumi-users`)
```
lumi-users/
├── avatars/
│   └── user-{user-id}.webp               # Profile pictures
├── faces/
│   ├── user-{user-id}-{timestamp}.webp   # Uploaded for try-on
│   └── ...                                # Auto-delete after 30 days
└── documents/
    └── prescription-{user-id}.pdf
```

**Image Specs:**
- Avatars: 400x400, quality 85%
- Faces: 1024x1024, quality 85%

**Lifecycle:** Unused face photos deleted after 30 days

---

### 9. Try-On Results Bucket (Private) (`lumi-tryon-results`)
```
lumi-tryon-results/
├── renders/
│   ├── tryon-{user-id}-{timestamp}.webp  # Final try-on images
│   ├── thumbnails/...
│   └── ...
└── temp/
    └── processing-{uuid}.webp             # Temp files during rendering
```

**Image Specs:**
- Renders: 1024x1024, quality 85%

**Lifecycle:** Auto-delete results after 7 days (privacy)

---

### 10. Reviews Pending Bucket (Private) (`lumi-reviews-pending`)
```
lumi-reviews-pending/
└── pending/
    ├── review-{review-id}-{timestamp}.webp  # Awaiting moderation
    └── ...
```

**Workflow:**
1. User uploads review photo → Stored here
2. Admin approves → Moved to `lumi-reviews` (public)
3. Admin rejects → Deleted

**Lifecycle:** Unapproved reviews deleted after 30 days

---

### 11. Orders Bucket (Private) (`lumi-orders`)
```
lumi-orders/
├── delivery-proofs/
│   └── order-{order-id}-{timestamp}.webp
├── receipts/
│   └── receipt-{order-id}.pdf
├── invoices/
│   └── invoice-{order-id}.pdf
└── order-history/
    └── order-{order-id}-photo.webp
```

**Image Specs:**
- Delivery proofs: 1200x1600, quality 80%

---

### 12. Admin Bucket (Private) (`lumi-admin`)
```
lumi-admin/
├── inventory/
│   ├── stock-{sku}-{timestamp}.webp      # Inventory photos
│   └── ...
├── quality-control/
│   ├── qc-{product-id}-pass.webp         # QC inspection photos
│   ├── qc-{product-id}-fail.webp
│   └── ...
├── import-documents/
│   ├── import-{date}-receipt.pdf
│   └── customs-docs.pdf
└── reports/
    └── monthly-report-{date}.pdf
```

**Image Specs:**
- Inventory: 1200x1200, quality 80%
- QC photos: 1600x1600, quality 90% (need detail)

---

### 13. Backups Bucket (Private) (`lumi-backups`)
```
lumi-backups/
├── 2026-01-27/
│   ├── database-backup.sql.gz
│   ├── images-backup.tar.gz
│   └── logs-backup.tar.gz
├── 2026-01-28/
│   └── ...
└── ...
```

---

## 🚀 Usage Examples

### Upload Product Image
```javascript
import imageService from './services/imageService.v2.js';

// Main product photo
const result = await imageService.uploadProductImage(buffer, 'rayban-aviator.jpg');

// Zoom detail photo
const zoom = await imageService.uploadProductZoom(buffer, 'rayban-aviator-detail.jpg');

// Color variant
const variant = await imageService.uploadByType(buffer, 'rayban-aviator-black.jpg', 'PRODUCT_VARIANT');
```

### Upload Brand Logo
```javascript
const logo = await imageService.uploadBrandLogo(buffer, 'rayban-logo.png');
```

### Upload Marketing Banner
```javascript
const banner = await imageService.uploadMarketingBanner(buffer, 'flash-sale-jan2026.jpg');
```

### Virtual Try-On Workflow
```javascript
// 1. Upload user face
const face = await imageService.uploadUserFace(buffer, 'selfie.jpg', userId);

// 2. Process try-on (your AR logic)
const result = processVirtualTryOn(face.url, glassesTemplateUrl);

// 3. Upload result
const tryonResult = await imageService.uploadTryOnResult(resultBuffer, 'result.jpg', userId);
```

### Review Photo Workflow
```javascript
// 1. User uploads review
const pending = await imageService.uploadReviewPhoto(buffer, 'review.jpg');

// 2. Admin approves
const approved = await imageService.approveReviewPhoto(pending.filename);
// Now in public bucket, accessible to everyone
```

### Admin Upload
```javascript
const qc = await imageService.uploadQCPhoto(buffer, 'qc-inspection.jpg');
const delivery = await imageService.uploadDeliveryProof(buffer, 'delivery.jpg', orderId);
```

---

## 📊 Storage Estimates

### Monthly Storage (Estimate for 1000 products)

| Category | Files | Avg Size | Total |
|----------|-------|----------|-------|
| Product images (5 per product) | 5000 | 500KB | 2.5GB |
| Product zoom images | 1000 | 2MB | 2GB |
| Brand logos | 50 | 100KB | 5MB |
| Marketing banners | 100 | 800KB | 80MB |
| Blog images | 50 | 600KB | 30MB |
| Try-on templates | 1000 | 1MB | 1GB |
| User avatars (10k users) | 10000 | 100KB | 1GB |
| Review photos | 500 | 600KB | 300MB |
| Try-on results (temp) | 1000 | 500KB | 500MB |
| Admin/Orders | 500 | 1MB | 500MB |

**Total Estimated Storage: ~8GB/month**

---

## 🔐 Security Best Practices

1. ✅ **Public buckets** - Products, brands, marketing (read-only)
2. ✅ **Private buckets** - User data, admin content (signed URLs only)
3. ✅ **Versioning** - Enabled for critical buckets (users, orders, admin)
4. ✅ **Lifecycle rules** - Auto-cleanup temp files
5. ✅ **CORS** - Configured for frontend/admin domains only
6. ✅ **File validation** - Size limits, type checking
7. ✅ **CDN** - CloudFront/CloudFlare for public assets

---

## 📝 Next Steps

1. Run `npm run docker:up` to start all services with buckets
2. Run `npm run minio:health` to verify setup
3. Update `.env` with your bucket names (if custom)
4. Implement signed URLs for private bucket access
5. Setup CDN for production (CloudFront recommended)
6. Configure backup cron jobs for `lumi-backups`

---

## 🎯 Production Checklist

- [ ] Move to AWS S3 or production MinIO cluster
- [ ] Setup CloudFront CDN distribution
- [ ] Configure backup automation
- [ ] Implement signed URL generation for private content
- [ ] Setup monitoring (storage usage, bandwidth)
- [ ] Configure lifecycle policies
- [ ] Enable bucket encryption
- [ ] Setup access logging
- [ ] Implement rate limiting on upload endpoints
- [ ] Add watermarking for product images (optional)
