# Postman Collections

## Available Collections

### 1. Review Photos - Multi-Bucket
**File:** `Review-Photos-Multi-Bucket.postman_collection.json`

**Features:**
- Upload review photos (user)
- Approve review photos (admin)
- Delete review photos from pending/public buckets (admin)
- Create review with uploaded photos
- Get product reviews

**Workflow:**
1. Upload photos → pending bucket (private)
2. Admin approves → move to public bucket
3. Create review with photo filenames
4. Public sees review with approved photos

**Import:**
```
File → Import → Review-Photos-Multi-Bucket.postman_collection.json
```

**Variables:**
- `baseUrl`: http://localhost:3000
- `userToken`: Your user JWT token
- `adminToken`: Your admin JWT token

---

### 2. Product S3 Upload
**File:** `Product-S3-Upload.postman_collection.json`

**Features:**
- Upload product images to MinIO S3
- Product image management

---

## Setup

### 1. Import Collection
```
Postman → File → Import → Select JSON file
```

### 2. Set Environment Variables
```
baseUrl: http://localhost:3000
userToken: <YOUR_USER_TOKEN>
adminToken: <YOUR_ADMIN_TOKEN>
```

### 3. Get Tokens

#### User Token
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

#### Admin Token
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "admin123"
  }'
```

---

## Testing Workflow

### Review Photos Test
1. **Upload Photos**
   - Request: `1. Upload Review Photos`
   - Select 1-5 image files
   - Copy filenames from response

2. **Approve Photo**
   - Request: `2. Approve Review Photo (Admin)`
   - Replace `:filename` with actual filename
   - Verify photo moved to public bucket

3. **Create Review**
   - Request: `5. Create Review with Photos`
   - Add photo filenames to `images` array
   - Submit review

4. **View Reviews**
   - Request: `6. Get Product Reviews`
   - See review with approved photos

---

## Tips

### Upload Files
- Use **form-data** body type
- Key: `photos`
- Type: `File`
- Select multiple files (max 5)

### Auth Headers
- Add `Authorization: Bearer {{userToken}}` for user endpoints
- Add `Authorization: Bearer {{adminToken}}` for admin endpoints

### Query Parameters
- Pending bucket: `?bucket=pending`
- Public bucket: `?bucket=public`

---

## Documentation
- [REVIEW_PHOTOS_API.md](../REVIEW_PHOTOS_API.md) - Full API docs
- [REVIEW_PHOTOS_QUICK_REF.md](../REVIEW_PHOTOS_QUICK_REF.md) - Quick reference
