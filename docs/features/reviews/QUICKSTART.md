# Review Photos - Quick Start Guide

## 🚀 Setup trong 5 phút

### 1. Backend Ready
```bash
cd backend
npm run dev
# Backend đã có sẵn API endpoints
```

### 2. Frontend - Sử dụng Component

```tsx
// frontend/app/review/create/page.tsx
import { ReviewPhotoUpload } from '@/components/reviews/review-photo-upload';

export default function CreateReview() {
  const [photos, setPhotos] = useState([]);

  return (
    <form>
      {/* Thêm component upload ảnh */}
      <ReviewPhotoUpload onPhotosUploaded={setPhotos} />
      
      {/* Submit với filenames */}
      <button onClick={() => {
        fetch('/api/reviews', {
          method: 'POST',
          body: JSON.stringify({
            productId: '...',
            rating: 5,
            content: 'Great!',
            images: photos.map(p => p.filename) // ['review-123.jpg', ...]
          })
        });
      }}>
        Submit
      </button>
    </form>
  );
}
```

### 3. Admin - Duyệt ảnh

Admin panel đã sẵn sàng! 

**Workflow:**
1. Mở `http://localhost:5173/reviews`
2. Click vào tab "Chờ duyệt"
3. Thấy review có ảnh → click thumbnail
4. Modal mở → click "Duyệt ảnh"
5. Done! Ảnh đã public

---

## 📋 API Endpoints

### User - Upload Photos
```bash
curl -X POST http://localhost:3000/api/reviews/upload-photos \
  -H "Authorization: Bearer USER_TOKEN" \
  -F "photos=@photo1.jpg" \
  -F "photos=@photo2.jpg"
```

### Admin - Approve Photo
```bash
curl -X PATCH http://localhost:3000/api/reviews/photos/FILENAME.jpg/approve \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

---

## 🎯 Component Props

```tsx
<ReviewPhotoUpload
  onPhotosUploaded={(photos) => {
    // photos: [{ filename, url, thumbnailUrl, status, ... }]
  }}
  maxPhotos={5} // Default: 5
  className="..." // Optional
/>
```

---

## 🔧 Files to Import

### Frontend
```tsx
import { ReviewPhotoUpload } from '@/components/reviews/review-photo-upload';
import { reviewsApi } from '@/lib/api-client';

// Upload photos
const result = await reviewsApi.uploadPhotos(files);

// Create review with photos
await reviewsApi.create({
  productId: '...',
  rating: 5,
  content: '...',
  images: result.photos.map(p => p.filename)
});
```

### Admin
```tsx
import { reviewsAPI } from '@/lib/api';

// Approve photo
await reviewsAPI.approvePhoto(filename);

// Delete photo
await reviewsAPI.deletePhoto(filename, 'pending');
```

---

## ✅ Checklist

### User Upload
- [ ] Component imported: `ReviewPhotoUpload`
- [ ] Handler set: `onPhotosUploaded`
- [ ] Submit with: `photos.map(p => p.filename)`

### Admin Approval
- [ ] Open ReviewsList page
- [ ] Click photo thumbnail
- [ ] Click "Duyệt ảnh" button
- [ ] Verify in public bucket

---

## 📚 Full Documentation

- [Complete Guide](./FRONTEND_ADMIN_REVIEW_PHOTOS.md)
- [Backend API](./backend/REVIEW_PHOTOS_API.md)
- [Troubleshooting](./backend/REVIEW_PHOTOS_TROUBLESHOOTING.md)
