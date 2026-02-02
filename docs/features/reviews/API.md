# Review Photos API - Multi-Bucket Implementation

## Overview
Review photo upload system với multi-bucket support:
- **PENDING**: `lumi-reviews-pending` (private) - photos chờ duyệt
- **APPROVED**: `lumi-reviews` (public) - photos đã duyệt, public access

## Architecture

```
User uploads photos
      ↓
[lumi-reviews-pending] (private bucket)
      ↓
Admin approves
      ↓
Move to [lumi-reviews] (public bucket)
      ↓
Public access via CDN
```

## API Endpoints

### 1. Upload Review Photos
Upload ảnh review (tối đa 5 ảnh/request)

**Endpoint:** `POST /api/reviews/upload-photos`

**Auth:** Required (protect middleware)

**Content-Type:** `multipart/form-data`

**Request:**
```bash
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "photos=@image1.jpg" \
  -F "photos=@image2.jpg" \
  -F "photos=@image3.jpg"
```

**Request Body:**
- `photos`: File[] - Mảng ảnh (max 5)
- Accepted formats: JPG, PNG, WebP, AVIF
- Max size: 10MB/file

**Response Success (200):**
```json
{
  "message": "Uploaded 3 photo(s). Awaiting moderation before publishing.",
  "photos": [
    {
      "filename": "review-1234567890-abc123.jpg",
      "url": null,
      "thumbnailUrl": "/reviews-pending/2024/01/thumbs/review-1234567890-abc123-thumb.jpg",
      "width": 1920,
      "height": 1080,
      "size": 245678,
      "blurhash": "LEHV6nWB2yk8pyo0adR*.7kCMdnj",
      "status": "PENDING"
    },
    {
      "filename": "review-1234567891-def456.jpg",
      "url": null,
      "thumbnailUrl": "/reviews-pending/2024/01/thumbs/review-1234567891-def456-thumb.jpg",
      "width": 1280,
      "height": 720,
      "size": 185234,
      "blurhash": "L9Ht6nWB2yk8pyo0adR*.7kCMdnj",
      "status": "PENDING"
    }
  ],
  "pending": true
}
```

**Response Error (400):**
```json
{
  "message": "No photos provided"
}
```

```json
{
  "message": "Maximum 5 photos allowed per review"
}
```

---

### 2. Approve Review Photo (Admin Only)
Duyệt ảnh review - move từ pending bucket sang public bucket

**Endpoint:** `PATCH /api/reviews/photos/:filename/approve`

**Auth:** Required (adminOnly)

**Request:**
```bash
curl -X PATCH http://localhost:3000/api/reviews/photos/review-1234567890-abc123.jpg/approve \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

**Response Success (200):**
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

**Internal Process:**
1. Download ảnh từ `lumi-reviews-pending`
2. Upload vào `lumi-reviews` (public bucket)
3. Xóa ảnh khỏi pending bucket
4. Trả về public URL mới

---

### 3. Delete Review Photo (Admin Only)
Xóa ảnh review từ pending hoặc public bucket

**Endpoint:** `DELETE /api/reviews/photos/:filename`

**Auth:** Required (adminOnly)

**Query Params:**
- `bucket`: string - `'pending'` hoặc `'public'` (default: `'pending'`)

**Request:**
```bash
# Delete from pending bucket
curl -X DELETE "http://localhost:9000/api/reviews/photos/review-1234567890-abc123.jpg?bucket=pending" \
  -H "Authorization: Bearer ADMIN_TOKEN"

# Delete from public bucket
curl -X DELETE "http://localhost:9000/api/reviews/photos/review-1234567890-abc123.jpg?bucket=public" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

**Response Success (200):**
```json
{
  "message": "Review photo deleted successfully",
  "bucket": "REVIEWS_PENDING"
}
```

**Response Error (404):**
```json
{
  "message": "Photo not found or already deleted"
}
```

---

## Frontend Integration

### React Example - Upload Photos

```jsx
import { useState } from 'react';

function ReviewPhotoUpload() {
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (files) => {
    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('photos', file);
    });

    setUploading(true);
    try {
      const response = await fetch('/api/reviews/upload-photos', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      const data = await response.json();
      
      if (response.ok) {
        setPhotos(data.photos);
        alert(data.message);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input 
        type="file" 
        multiple 
        accept="image/*"
        max={5}
        onChange={(e) => handleUpload(e.target.files)}
        disabled={uploading}
      />
      
      {uploading && <p>Uploading...</p>}
      
      <div className="preview-grid">
        {photos.map(photo => (
          <div key={photo.filename}>
            <img 
              src={photo.thumbnailUrl} 
              alt="Review"
              style={{ filter: `blur(${photo.blurhash ? 0 : 20}px)` }}
            />
            <p>Status: {photo.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### Admin Panel - Approve Photos

```jsx
function AdminReviewPhotoModeration({ filename }) {
  const [approving, setApproving] = useState(false);

  const handleApprove = async () => {
    setApproving(true);
    try {
      const response = await fetch(`/api/reviews/photos/${filename}/approve`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      const data = await response.json();
      
      if (response.ok) {
        alert('Photo approved and published!');
        console.log('New public URL:', data.photo.publicUrl);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error('Approval failed:', error);
    } finally {
      setApproving(false);
    }
  };

  const handleDelete = async (bucket = 'pending') => {
    if (!confirm('Delete this photo?')) return;

    try {
      const response = await fetch(`/api/reviews/photos/${filename}?bucket=${bucket}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      const data = await response.json();
      if (response.ok) {
        alert('Photo deleted');
      }
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  return (
    <div>
      <button onClick={handleApprove} disabled={approving}>
        Approve & Publish
      </button>
      <button onClick={() => handleDelete('pending')}>
        Delete from Pending
      </button>
    </div>
  );
}
```

---

## Workflow Example

### User Journey

1. **User uploads review photos:**
```bash
POST /api/reviews/upload-photos
```
→ Photos stored in `lumi-reviews-pending` (private)
→ User receives pending status

2. **User submits review:**
```bash
POST /api/reviews
Body: {
  "productId": "prod-123",
  "rating": 5,
  "title": "Great product!",
  "content": "Love it",
  "images": [
    "review-1234567890-abc123.jpg",
    "review-1234567891-def456.jpg"
  ]
}
```

3. **Admin reviews pending photos:**
```bash
GET /api/reviews?status=PENDING
```

4. **Admin approves photo:**
```bash
PATCH /api/reviews/photos/review-1234567890-abc123.jpg/approve
```
→ Photo moved to `lumi-reviews` (public)
→ Public URL: `http://localhost:9000/lumi-reviews/2024/01/review-1234567890-abc123.jpg`

5. **Admin approves review:**
```bash
PATCH /api/reviews/{reviewId}/moderate
Body: { "status": "APPROVED" }
```

6. **Public sees review with photos:**
```bash
GET /api/reviews/product/prod-123
```

---

## Image Processing Details

### Upload to Pending Bucket
```javascript
imageService.uploadReviewPhoto(buffer, filename)
```
**Generates:**
- Original: `/reviews-pending/YYYY/MM/review-{timestamp}-{hash}.jpg`
- Thumbnail: `/reviews-pending/YYYY/MM/thumbs/review-{timestamp}-{hash}-thumb.jpg` (400px)
- Blurhash for placeholder

### Approve to Public Bucket
```javascript
imageService.approveReviewPhoto(filename)
```
**Process:**
1. Download from `lumi-reviews-pending`
2. Re-upload to `lumi-reviews` (same folder structure)
3. Delete from pending
4. Return public URL

### Bucket Policies
```javascript
// REVIEWS_PENDING: Private (admin only)
BUCKETS.REVIEWS_PENDING = {
  name: 'lumi-reviews-pending',
  access: 'private'
}

// REVIEWS_PUBLIC: Public read
BUCKETS.REVIEWS_PUBLIC = {
  name: 'lumi-reviews',
  access: 'public'
}
```

---

## Testing

### Test Upload
```bash
# Create test image
curl -o test-review.jpg https://picsum.photos/1200/800

# Upload
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "photos=@test-review.jpg"
```

### Test Approval
```bash
curl -X PATCH http://localhost:3000/api/reviews/photos/review-1234567890-abc123.jpg/approve \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

### Verify Buckets
```bash
# Check pending bucket (should be empty after approval)
npm run minio:health

# List files in pending bucket
docker exec lumi-minio mc ls minio/lumi-reviews-pending/

# List files in public bucket
docker exec lumi-minio mc ls minio/lumi-reviews/
```

---

## Security Considerations

1. **Private Pending Bucket**: Photos chờ duyệt không public
2. **Admin-Only Approval**: Chỉ admin mới approve được
3. **File Type Validation**: Chỉ accept image files
4. **Size Limits**: Max 10MB/file, max 5 files
5. **Auth Required**: Cần token để upload

## Error Handling

### Common Errors
```javascript
// No photos provided
{ "message": "No photos provided" }

// Too many photos
{ "message": "Maximum 5 photos allowed per review" }

// File too large (multer)
{ "message": "File quá lớn. Kích thước tối đa là 10MB." }

// Invalid file type
{ "message": "Chỉ chấp nhận file ảnh!" }

// Photo not found (delete/approve)
{ "message": "Photo not found or already deleted" }
```

---

## Related Documentation
- [MINIO_EYEWEAR_STRUCTURE.md](./MINIO_EYEWEAR_STRUCTURE.md) - Full bucket architecture
- [API_ENDPOINTS.md](./API_ENDPOINTS.md) - All API endpoints
- [imageService.js](./src/services/imageService.js) - Image upload service
