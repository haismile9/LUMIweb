# Frontend & Admin - Review Photos Integration Guide

## 📋 Tổng quan

Đã tích hợp đầy đủ **multi-bucket review photo upload** vào cả Frontend (Next.js) và Admin (React):

### ✅ Tính năng đã implement
1. **Frontend (User)**: Upload ảnh review với preview
2. **Admin (Review Moderation)**: Duyệt/xóa ảnh review
3. **API Integration**: Cả 2 platforms kết nối backend API mới

---

## 🚀 Frontend (Next.js) Implementation

### 1. Component: ReviewPhotoUpload

**File:** `frontend/components/reviews/review-photo-upload.tsx`

**Features:**
- ✅ Upload tối đa 5 ảnh/review
- ✅ Preview realtime khi đang upload
- ✅ Hiển thị trạng thái PENDING sau khi upload
- ✅ Remove ảnh trước khi submit
- ✅ Thumbnail preview với blurhash
- ✅ File size validation (max 10MB)

**Usage:**
```tsx
import { ReviewPhotoUpload } from '@/components/reviews/review-photo-upload';
import { useState } from 'react';

function CreateReviewForm() {
  const [uploadedPhotos, setUploadedPhotos] = useState([]);

  const handlePhotosUploaded = (photos) => {
    setUploadedPhotos(photos);
    // photos: [{ filename, url, thumbnailUrl, width, height, size, blurhash, status }]
  };

  const handleSubmitReview = async () => {
    const filenames = uploadedPhotos.map(p => p.filename);
    
    await fetch('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({
        productId: 'xxx',
        rating: 5,
        title: 'Great!',
        content: 'Love it',
        images: filenames, // Array of filenames
      }),
    });
  };

  return (
    <form>
      {/* ... other form fields ... */}
      
      <ReviewPhotoUpload
        onPhotosUploaded={handlePhotosUploaded}
        maxPhotos={5}
      />
      
      <button onClick={handleSubmitReview}>Submit Review</button>
    </form>
  );
}
```

### 2. API Client Updates

**File:** `frontend/lib/api-client.ts`

**New Methods:**
```typescript
// Upload review photos
reviewsApi.uploadPhotos(files: File[]) => Promise<{
  message: string;
  photos: Array<{
    filename: string;
    url: string | null;
    thumbnailUrl: string;
    width: number;
    height: number;
    size: number;
    blurhash?: string;
    status: 'PENDING';
  }>;
  pending: true;
}>

// Check review status for products
reviewsApi.checkStatus(productIds: string[]) => Promise<{
  data: {
    [productId: string]: {
      id: string;
      rating: number;
      status: string;
      createdAt: string;
    }
  }
}>
```

**Example:**
```typescript
import { reviewsApi } from '@/lib/api-client';

// Upload photos
const files = Array.from(fileInput.files);
const result = await reviewsApi.uploadPhotos(files);

console.log(result.photos); 
// [{ filename: 'review-123-abc.jpg', status: 'PENDING', ... }]

// Check if user reviewed products
const status = await reviewsApi.checkStatus(['product-1', 'product-2']);
console.log(status.data);
// { 'product-1': { id: 'review-1', rating: 5, status: 'APPROVED' } }
```

### 3. Integration Example

**Update:** `frontend/app/account/reviews/page.tsx` (hoặc tạo form mới)

```tsx
'use client';

import { useState } from 'react';
import { ReviewPhotoUpload } from '@/components/reviews/review-photo-upload';
import { reviewsApi } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function CreateReviewPage({ productId }: { productId: string }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Submit review with photo filenames
      await reviewsApi.create({
        productId,
        rating,
        title,
        content,
        images: photos.map(p => p.filename), // ['review-123.jpg', 'review-456.jpg']
      });

      alert('Đánh giá đã được gửi! Ảnh sẽ được kiểm duyệt trước khi hiển thị.');
      // Redirect or reset form
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label>Đánh giá sao</label>
        <StarRating value={rating} onChange={setRating} />
      </div>

      <div>
        <label>Tiêu đề</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div>
        <label>Nội dung</label>
        <Textarea value={content} onChange={(e) => setContent(e.target.value)} />
      </div>

      <div>
        <label>Thêm ảnh (tùy chọn)</label>
        <ReviewPhotoUpload
          onPhotosUploaded={setPhotos}
          maxPhotos={5}
        />
        {photos.length > 0 && (
          <p className="text-sm text-yellow-600 mt-2">
            {photos.length} ảnh đang chờ duyệt
          </p>
        )}
      </div>

      <Button type="submit" disabled={submitting}>
        {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
      </Button>
    </form>
  );
}
```

---

## 🛠️ Admin (React) Implementation

### 1. API Client Updates

**File:** `admin/src/lib/api.ts`

**New Methods:**
```typescript
reviewsAPI.approvePhoto(filename: string) => Promise<{
  message: string;
  photo: {
    filename: string;
    url: string;
    bucket: string;
    publicUrl: string;
  }
}>

reviewsAPI.deletePhoto(filename: string, bucket: 'pending' | 'public') => Promise<{
  message: string;
  bucket: string;
}>
```

### 2. ReviewsList Updates

**File:** `admin/src/pages/reviews/ReviewsList.tsx`

**New Features:**
- ✅ Hiển thị thumbnail ảnh review trong table
- ✅ Click ảnh để preview full size
- ✅ Approve photo (pending → public bucket)
- ✅ Delete photo từ pending hoặc public bucket
- ✅ Photo moderation modal

**UI Flow:**
1. Admin thấy review với ảnh trong table
2. Click vào thumbnail → mở modal preview
3. Trong modal có 3 buttons:
   - **Duyệt ảnh**: Move từ pending → public bucket
   - **Xóa (Pending)**: Xóa khỏi pending bucket
   - **Xóa (Public)**: Xóa khỏi public bucket

**Code đã implement:**
```tsx
// Display thumbnails in table
{review.images && review.images.length > 0 && (
  <div className="flex gap-1 mt-2">
    {review.images.slice(0, 3).map((img: string, idx: number) => (
      <button
        key={idx}
        onClick={() => setSelectedPhoto({ filename: img, url: `${IMAGE_BASE_URL}${img}` })}
        className="relative w-12 h-12 rounded border hover:border-blue-500"
      >
        <img src={`${IMAGE_BASE_URL}${img}`} alt={`Review ${idx + 1}`} />
      </button>
    ))}
  </div>
)}

// Photo preview modal with approval buttons
{selectedPhoto && (
  <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50">
    <div className="max-w-4xl w-full bg-white rounded-lg p-6">
      <img src={selectedPhoto.url} className="w-full max-h-[60vh] object-contain" />
      
      <div className="flex gap-2 justify-end">
        <Button onClick={() => handleApprovePhoto(selectedPhoto.filename)}>
          Duyệt ảnh
        </Button>
        <Button onClick={() => handleDeletePhoto(selectedPhoto.filename, 'pending')}>
          Xóa (Pending)
        </Button>
        <Button onClick={() => handleDeletePhoto(selectedPhoto.filename, 'public')}>
          Xóa (Public)
        </Button>
      </div>
    </div>
  </div>
)}
```

---

## 🔄 Workflow End-to-End

### User Journey
```
1. User tạo review
   ├─ Upload 3 photos via ReviewPhotoUpload component
   ├─ Photos → lumi-reviews-pending (private bucket)
   ├─ Receive filenames: ['review-123.jpg', 'review-456.jpg', 'review-789.jpg']
   └─ Submit review with filenames in images array

2. Review được tạo
   ├─ Status: PENDING (if not verified purchase)
   ├─ Images: ['review-123.jpg', ...] (filenames only)
   └─ Photos hidden from public (in pending bucket)

3. Admin duyệt review
   ├─ Xem review trong ReviewsList
   ├─ Click vào thumbnail để preview ảnh
   ├─ Click "Duyệt ảnh" cho mỗi ảnh
   │   └─ Photo moved: pending → public bucket
   ├─ Click "Phê duyệt" review
   │   └─ Review status: PENDING → APPROVED
   └─ Public có thể thấy review với ảnh

4. Public xem review
   ├─ GET /api/reviews/product/:productId
   ├─ Chỉ thấy APPROVED reviews
   ├─ Ảnh load từ public bucket
   └─ URL: http://localhost:9000/lumi-reviews/2024/01/review-123.jpg
```

---

## 📂 Files Created/Modified

### Frontend
```
✅ frontend/components/reviews/review-photo-upload.tsx (NEW)
   - Component upload ảnh review
   - Preview, remove, status display
   
✅ frontend/lib/api-client.ts (UPDATED)
   + reviewsApi.uploadPhotos(files)
   + reviewsApi.checkStatus(productIds)
```

### Admin
```
✅ admin/src/lib/api.ts (UPDATED)
   + reviewsAPI.approvePhoto(filename)
   + reviewsAPI.deletePhoto(filename, bucket)
   
✅ admin/src/pages/reviews/ReviewsList.tsx (UPDATED)
   + Photo thumbnails in review table
   + Photo preview modal
   + Approve/Delete photo buttons
```

---

## 🎯 Usage Examples

### Frontend - Tạo review với ảnh
```tsx
import { ReviewPhotoUpload } from '@/components/reviews/review-photo-upload';

function ReviewForm() {
  const [photos, setPhotos] = useState([]);

  return (
    <>
      <ReviewPhotoUpload onPhotosUploaded={setPhotos} />
      
      <button onClick={async () => {
        await reviewsApi.create({
          productId: 'xxx',
          rating: 5,
          content: 'Great!',
          images: photos.map(p => p.filename),
        });
      }}>
        Submit
      </button>
    </>
  );
}
```

### Admin - Duyệt ảnh
```tsx
// ReviewsList.tsx already implemented
// Admin clicks on photo thumbnail → modal opens
// Click "Duyệt ảnh" → photo approved

const handleApprovePhoto = async (filename) => {
  await reviewsAPI.approvePhoto(filename);
  // Photo moved from lumi-reviews-pending → lumi-reviews
  toast.success('Đã duyệt ảnh');
};
```

---

## 🔧 Configuration

### Environment Variables

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:5002/api
```

**Admin (.env):**
```env
VITE_API_URL=http://127.0.0.1:5002/api
```

### MinIO Buckets

```javascript
// Already configured in backend
BUCKETS.REVIEWS_PENDING = {
  name: 'lumi-reviews-pending',
  access: 'private', // Admin only
}

BUCKETS.REVIEWS_PUBLIC = {
  name: 'lumi-reviews',
  access: 'public', // Public read
}
```

---

## ⚡ Testing

### Test Frontend Upload
1. Start frontend: `cd frontend && npm run dev`
2. Login as user
3. Navigate to create review page
4. Click "Thêm ảnh"
5. Select 1-5 images
6. Verify upload progress
7. Check photos list shows "Chờ duyệt" status
8. Submit review
9. Verify filenames saved in review.images

### Test Admin Approval
1. Start admin: `cd admin && npm run dev`
2. Login as admin
3. Go to Reviews → Chờ duyệt tab
4. See reviews with photo thumbnails
5. Click thumbnail → modal opens
6. Click "Duyệt ảnh"
7. Verify success toast
8. Check photo in public bucket:
```bash
docker exec lumi-minio mc ls minio/lumi-reviews/2024/
```

---

## 🐛 Troubleshooting

### Frontend Issues

**"No photos provided"**
- Check file input has files selected
- Verify form-data is being sent correctly

**"Unauthorized"**
- Check token in localStorage (Redux persist)
- Verify getToken() function returns valid token

**Image not loading**
- Check IMAGE_BASE_URL points to correct MinIO
- Verify bucket exists: `npm run minio:health`
- Check browser console for CORS errors

### Admin Issues

**Photo thumbnail not showing**
- Check IMAGE_BASE_URL in admin/src/lib/api.ts
- Verify photo exists in bucket
- Check browser network tab for 404 errors

**Approve photo fails**
- Verify filename is correct (no URL encoding issues)
- Check photo exists in pending bucket
- Check admin token is valid

---

## 📚 Related Documentation

- **Backend API**: [REVIEW_PHOTOS_API.md](../../backend/REVIEW_PHOTOS_API.md)
- **Quick Reference**: [REVIEW_PHOTOS_QUICK_REF.md](../../backend/REVIEW_PHOTOS_QUICK_REF.md)
- **Troubleshooting**: [REVIEW_PHOTOS_TROUBLESHOOTING.md](../../backend/REVIEW_PHOTOS_TROUBLESHOOTING.md)
- **MinIO Setup**: [MINIO_EYEWEAR_STRUCTURE.md](../../backend/MINIO_EYEWEAR_STRUCTURE.md)

---

## ✅ Summary

### Frontend Checklist
- ✅ ReviewPhotoUpload component created
- ✅ API client updated with uploadPhotos method
- ✅ Preview & remove functionality
- ✅ Status display (PENDING)
- ✅ Integration example provided

### Admin Checklist
- ✅ Photo thumbnails in review table
- ✅ Photo preview modal
- ✅ Approve photo button (pending → public)
- ✅ Delete photo from pending/public buckets
- ✅ Toast notifications for actions

### Backend Integration
- ✅ POST /api/reviews/upload-photos
- ✅ PATCH /api/reviews/photos/:filename/approve
- ✅ DELETE /api/reviews/photos/:filename?bucket=pending|public
- ✅ Multi-bucket support (pending + public)
- ✅ Auto thumbnail generation
- ✅ Blurhash for placeholders

**Status:** ✅ Full Integration Complete
**Date:** 2025-01-27
