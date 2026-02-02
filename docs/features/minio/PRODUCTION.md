# MinIO Production Setup Guide

## 📦 Cấu Trúc Multi-Bucket

Dự án sử dụng cấu trúc multi-bucket để tách biệt dữ liệu và phân quyền truy cập:

### Public Buckets (Accessible without auth)

| Bucket | Description | Lifecycle | Versioning |
|--------|-------------|-----------|------------|
| `lumi-products` | Product images & thumbnails | Temp files: 1 day<br>Archived: 90 days | ✅ |
| `lumi-categories` | Category & collection images | - | ❌ |
| `lumi-static` | Logos, banners, icons | - | ❌ |

### Private Buckets (Require authentication)

| Bucket | Description | Versioning |
|--------|-------------|------------|
| `lumi-users` | User avatars & documents | ✅ |
| `lumi-orders` | Invoices, receipts, labels | ✅ |
| `lumi-backups` | Database & file backups | ✅ |

## 🚀 Setup Instructions

### 1. Update Environment Variables

```bash
# .env
# MinIO / S3
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_ACCESS_KEY=admin
S3_SECRET_KEY=secret123
S3_PUBLIC_URL=http://localhost:9000

# Bucket names (optional - defaults are fine)
S3_BUCKET_PRODUCTS=lumi-products
S3_BUCKET_CATEGORIES=lumi-categories
S3_BUCKET_STATIC=lumi-static
S3_BUCKET_USERS=lumi-users
S3_BUCKET_ORDERS=lumi-orders
S3_BUCKET_BACKUPS=lumi-backups
```

### 2. Initialize Buckets

Run the initialization script to create all buckets with proper configuration:

```bash
# Using npm script (recommended)
npm run minio:init

# Or directly
node src/scripts/init-minio-buckets.js
```

This will:
- ✅ Create all 6 buckets
- ✅ Set public/private access policies
- ✅ Enable versioning for important buckets
- ✅ Configure lifecycle rules for auto-cleanup
- ✅ Run health checks

### 3. Add NPM Script

Add to `package.json`:

```json
{
  "scripts": {
    "minio:init": "node src/scripts/init-minio-buckets.js",
    "minio:health": "node -e \"import('./src/config/minio-buckets.js').then(m => m.checkBucketsHealth())\""
  }
}
```

## 📁 File Path Structure

### Products Bucket (`lumi-products`)

```
lumi-products/
├── products/
│   ├── 1738001234567-a1b2c3d4e5f6g7h8.webp
│   └── thumbnails/
│       └── 1738001234567-a1b2c3d4e5f6g7h8.webp
├── temp/                    # Auto-deleted after 24h
│   └── preview-xxx.webp
└── archived/                # Old product images
    └── product-xxx.webp
```

### Categories Bucket (`lumi-categories`)

```
lumi-categories/
├── categories/
│   └── category-image-xxx.webp
└── collections/
    └── collection-banner-xxx.webp
```

### Users Bucket (`lumi-users`) - Private

```
lumi-users/
├── avatars/
│   └── user-{userId}-xxx.webp
└── documents/
    └── verification-{userId}-xxx.pdf
```

### Orders Bucket (`lumi-orders`) - Private

```
lumi-orders/
├── invoices/
│   └── invoice-{orderId}.pdf
├── receipts/
│   └── receipt-{orderId}.pdf
└── shipping-labels/
    └── label-{orderId}.pdf
```

## 💻 Usage in Code

### Upload Product Image

```javascript
import imageService from './services/imageService.v2.js';

// Upload product image
const result = await imageService.uploadProductImage(
  fileBuffer,
  'product.jpg',
  {
    resize: { width: 1200, height: 1200 },
    quality: 85,
    generateThumbnail: true,
  }
);

console.log(result);
// {
//   url: 'http://localhost:9000/lumi-products/products/xxx.webp',
//   thumbnailUrl: 'http://localhost:9000/lumi-products/products/thumbnails/xxx.webp',
//   filename: 'products/xxx.webp',
//   bucket: 'lumi-products',
//   width: 1200,
//   height: 1200,
//   blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
// }
```

### Upload Category Image

```javascript
const result = await imageService.uploadCategoryImage(
  fileBuffer,
  'category.jpg'
);
```

### Upload User Avatar

```javascript
const result = await imageService.uploadUserAvatar(
  fileBuffer,
  'avatar.jpg'
);
```

### Delete Image

```javascript
// Delete product image
await imageService.deleteImage('products/xxx.webp', 'PRODUCTS');

// Delete user avatar
await imageService.deleteImage('avatars/user-xxx.webp', 'USERS');
```

### Archive Image (Soft Delete)

```javascript
await imageService.archiveImage('products/old-product.webp', 'PRODUCTS');
// Moves to: archived/old-product.webp
```

## 🔒 Access Control

### Public Buckets
- Direct URL access allowed
- No authentication required
- Suitable for: Product images, category banners, static assets

### Private Buckets
- Direct URL access **DENIED**
- Require signed URLs (implement separately)
- Suitable for: User documents, invoices, backups

## 🌐 Production Deployment

### 1. Use External MinIO or S3

Update `.env` for production:

```bash
# Production S3
S3_ENDPOINT=https://s3.amazonaws.com
S3_REGION=ap-southeast-1
S3_ACCESS_KEY=YOUR_AWS_ACCESS_KEY
S3_SECRET_KEY=YOUR_AWS_SECRET_KEY
S3_PUBLIC_URL=https://cdn.yourwebsite.com  # CloudFront URL

# Or MinIO Production
S3_ENDPOINT=https://minio.yourwebsite.com
S3_REGION=us-east-1
S3_ACCESS_KEY=YOUR_MINIO_ACCESS_KEY
S3_SECRET_KEY=YOUR_MINIO_SECRET_KEY
S3_PUBLIC_URL=https://cdn.yourwebsite.com
```

### 2. Setup CDN (CloudFront / CloudFlare)

1. Create CloudFront distribution pointing to your S3/MinIO
2. Configure origin for each bucket
3. Set cache policies:
   - **Products/Categories/Static**: Max-Age 1 year
   - **Users/Orders**: No cache or short TTL

### 3. Enable CORS

Already configured in `minio-buckets.js`, but verify in production:

```javascript
// Allowed origins
const allowedOrigins = [
  'https://yourwebsite.com',
  'https://admin.yourwebsite.com',
];
```

### 4. Backup Strategy

```bash
# Daily cron job to backup database
0 2 * * * /path/to/backup-script.sh

# backup-script.sh
#!/bin/bash
DATE=$(date +%Y-%m-%d)
pg_dump $DATABASE_URL | gzip > /tmp/backup-$DATE.sql.gz
aws s3 cp /tmp/backup-$DATE.sql.gz s3://lumi-backups/$DATE/
```

### 5. Monitor Storage Usage

```bash
# Check bucket sizes
npm run minio:health

# AWS CLI (if using S3)
aws s3 ls s3://lumi-products --recursive --human-readable --summarize
```

## 🔧 Troubleshooting

### Bucket Already Exists Error

```bash
# Check existing buckets
aws s3 ls --endpoint-url http://localhost:9000

# Or MinIO CLI
mc ls local/
```

### Access Denied

```bash
# Verify bucket policy
aws s3api get-bucket-policy --bucket lumi-products --endpoint-url http://localhost:9000

# Reset policy
npm run minio:init
```

### Connection Refused

```bash
# Check MinIO is running
docker ps | grep minio

# Or start MinIO
docker run -p 9000:9000 -p 9001:9001 minio/minio server /data --console-address ":9001"
```

## 📊 Monitoring & Metrics

### Key Metrics to Monitor

1. **Storage Usage**: Track bucket sizes
2. **Request Count**: API calls per bucket
3. **Error Rate**: Failed uploads/downloads
4. **Bandwidth**: Data transfer costs

### Recommended Tools

- **MinIO Console**: http://localhost:9001
- **CloudWatch** (AWS S3): Automated metrics
- **Grafana + Prometheus**: Custom dashboards

## 🎯 Best Practices

1. ✅ **Use versioning** for important buckets
2. ✅ **Set lifecycle rules** to auto-cleanup temp files
3. ✅ **Enable CORS** only for required origins
4. ✅ **Use CDN** for public assets
5. ✅ **Backup regularly** to separate bucket
6. ✅ **Monitor costs** and optimize storage class
7. ✅ **Use signed URLs** for private content
8. ✅ **Implement rate limiting** on upload endpoints

## 🔄 Migration from Old Structure

If you have existing images in the old `lumi` bucket:

```bash
# Run migration script (to be created)
npm run migrate:buckets

# Manual migration
aws s3 sync s3://lumi/product/ s3://lumi-products/products/ --endpoint-url http://localhost:9000
```

## 📝 Additional Resources

- [MinIO Documentation](https://min.io/docs/minio/linux/index.html)
- [AWS S3 Best Practices](https://docs.aws.amazon.com/AmazonS3/latest/userguide/best-practices.html)
- [CloudFront with S3](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistS3AndCustomOrigins.html)
