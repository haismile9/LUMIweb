# LUMI Web - API Specification

API spec cho Frontend (Next.js) tích hợp với Backend.

## 📋 Table of Contents
- [Products API](#products-api)
- [Categories API](#categories-api)
- [Collections API](#collections-api)
- [Authentication API](#authentication-api)
- [Pages (CMS) API](#pages-cms-api)
- [Settings API](#settings-api)
- [Filters & Search](#filters--search)
- [Response Format](#response-format)

---

## 🛍️ Products API

### 1. Get All Products (with filters & pagination)

**Endpoint:** `GET /api/products`

**Query Parameters:**
```typescript
{
  page?: number;           // Default: 1
  limit?: number;          // Default: 20, Max: 100
  sort?: string;           // 'PRICE_ASC' | 'PRICE_DESC' | 'CREATED_DESC' | 'TITLE_ASC' | 'BEST_SELLING'
  q?: string;              // Search query (title, description)
  categoryId?: string;     // Filter by category
  minPrice?: number;       // Minimum price
  maxPrice?: number;       // Maximum price
  tags?: string[];         // Filter by tags (comma-separated)
  status?: string;         // 'ACTIVE' | 'DRAFT' | 'ARCHIVED' (admin only)
  isFeatured?: boolean;    // Featured products only
}
```

**Request Example:**
```bash
GET /api/products?page=1&limit=20&sort=PRICE_ASC&categoryId=electronics&minPrice=100&maxPrice=1000
```

**Response (200):**
```json
{
  "data": [
    {
      "id": "clxxx123",
      "title": "Wireless Headphones",
      "handle": "wireless-headphones",
      "description": "High-quality wireless headphones with noise cancellation.",
      "descriptionHtml": "<p>High-quality wireless headphones...</p>",
      "productType": "Electronics",
      "vendor": "AudioTech",
      "tags": ["audio", "wireless", "premium"],
      "status": "ACTIVE",
      "availableForSale": true,
      "isFeatured": true,
      "currencyCode": "VND",
      "categoryId": "cat123",
      "category": {
        "id": "cat123",
        "name": "Electronics",
        "slug": "electronics"
      },
      "featuredImage": {
        "url": "https://example.com/image.jpg",
        "altText": "Wireless Headphones",
        "width": 800,
        "height": 800,
        "thumbhash": "base64..."
      },
      "images": [
        {
          "id": "img1",
          "url": "https://example.com/image1.jpg",
          "altText": "Front view",
          "width": 800,
          "height": 800,
          "position": 0
        }
      ],
      "priceRange": {
        "minVariantPrice": {
          "amount": "199.99",
          "currencyCode": "VND"
        },
        "maxVariantPrice": {
          "amount": "299.99",
          "currencyCode": "VND"
        }
      },
      "compareAtPrice": {
        "amount": "349.99",
        "currencyCode": "VND"
      },
      "options": [
        {
          "id": "opt1",
          "name": "Color",
          "position": 0,
          "values": [
            { "id": "val1", "name": "Black" },
            { "id": "val2", "name": "White" }
          ]
        }
      ],
      "variants": [
        {
          "id": "var1",
          "title": "Black",
          "sku": "WH-001-BLK",
          "price": {
            "amount": "199.99",
            "currencyCode": "VND"
          },
          "compareAtPrice": {
            "amount": "349.99",
            "currencyCode": "VND"
          },
          "availableForSale": true,
          "inventoryQuantity": 50,
          "selectedOptions": [
            { "name": "Color", "value": "Black" }
          ]
        }
      ],
      "seo": {
        "title": "Wireless Headphones - Premium Audio",
        "description": "High-quality wireless headphones..."
      },
      "createdAt": "2026-01-10T00:00:00.000Z",
      "updatedAt": "2026-01-10T00:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### 2. Get Single Product by Handle

**Endpoint:** `GET /api/products/:handle`

**Request Example:**
```bash
GET /api/products/wireless-headphones
```

**Response (200):**
```json
{
  "id": "clxxx123",
  "title": "Wireless Headphones",
  "handle": "wireless-headphones",
  "description": "High-quality wireless headphones...",
  "descriptionHtml": "<p>High-quality...</p>",
  "productType": "Electronics",
  "vendor": "AudioTech",
  "tags": ["audio", "wireless"],
  "availableForSale": true,
  "category": {
    "id": "cat123",
    "name": "Electronics",
    "slug": "electronics",
    "path": "/shop/electronics"
  },
  "featuredImage": { /* ... */ },
  "images": [ /* ... */ ],
  "priceRange": { /* ... */ },
  "options": [ /* ... */ ],
  "variants": [ /* ... */ ],
  "seo": { /* ... */ },
  "reviews": {
    "averageRating": 4.5,
    "totalCount": 120
  },
  "createdAt": "2026-01-10T00:00:00.000Z",
  "updatedAt": "2026-01-10T00:00:00.000Z"
}
```

**Error (404):**
```json
{
  "message": "Product not found"
}
```

---

### 3. Get Product by ID

**Endpoint:** `GET /api/products/id/:id`

**Request Example:**
```bash
GET /api/products/id/clxxx123
```

**Response:** Same as Get Single Product

---

### 4. Get Featured Products

**Endpoint:** `GET /api/products/featured`

**Query Parameters:**
```typescript
{
  limit?: number;  // Default: 10, Max: 20
}
```

**Request Example:**
```bash
GET /api/products/featured?limit=8
```

**Response (200):**
```json
{
  "data": [ /* Array of products */ ],
  "total": 8
}
```

---

### 5. Create Product (Admin)

**Endpoint:** `POST /api/products`

**Auth:** Required (Admin/Staff)

**Request Body:**
```json
{
  "title": "New Product",
  "handle": "new-product",  // Auto-generated from title if not provided
  "description": "Product description",
  "descriptionHtml": "<p>Product description</p>",
  "productType": "Electronics",
  "vendor": "BrandName",
  "tags": ["tag1", "tag2"],
  "categoryId": "cat123",
  "status": "ACTIVE",
  "isFeatured": false,
  "seo": {
    "title": "SEO Title",
    "description": "SEO Description"
  },
  "options": [
    {
      "name": "Color",
      "values": ["Red", "Blue"]
    },
    {
      "name": "Size",
      "values": ["S", "M", "L"]
    }
  ],
  "variants": [
    {
      "title": "Red / S",
      "sku": "PROD-001-RS",
      "price": "99.99",
      "compareAtPrice": "129.99",
      "inventoryQuantity": 100,
      "selectedOptions": [
        { "name": "Color", "value": "Red" },
        { "name": "Size", "value": "S" }
      ]
    }
  ]
}
```

**Response (201):**
```json
{
  "message": "Product created successfully",
  "product": { /* Full product object */ }
}
```

---

### 6. Update Product (Admin)

**Endpoint:** `PUT /api/products/:id`

**Auth:** Required (Admin/Staff)

**Request Body:** Same as Create (partial update supported)

**Response (200):**
```json
{
  "message": "Product updated successfully",
  "product": { /* Updated product */ }
}
```

---

### 7. Delete Product (Admin)

**Endpoint:** `DELETE /api/products/:id`

**Auth:** Required (Admin)

**Query Parameters:**
```typescript
{
  permanent?: boolean;  // true = hard delete, false = soft delete (default)
}
```

**Response (200):**
```json
{
  "message": "Product deleted successfully"
}
```

---

### 8. Upload Product Images (Admin)

**Endpoint:** `POST /api/products/:id/images`

**Auth:** Required (Admin/Staff)

**Content-Type:** `multipart/form-data`

**Request Body:**
```
images: File[]      // Multiple images
altText?: string[]  // Alt text for each image
```

**Response (200):**
```json
{
  "message": "Images uploaded successfully",
  "images": [
    {
      "id": "img1",
      "url": "https://cdn.example.com/...",
      "altText": "Product image",
      "width": 800,
      "height": 800
    }
  ]
}
```

---

### 9. Get Product Variants

**Endpoint:** `GET /api/products/:id/variants`

**Response (200):**
```json
{
  "data": [
    {
      "id": "var1",
      "title": "Red / Small",
      "sku": "PROD-001-RS",
      "price": { /* ... */ },
      "availableForSale": true,
      "inventoryQuantity": 50,
      "selectedOptions": [ /* ... */ ]
    }
  ]
}
```

---

### 10. Check Variant Availability

**Endpoint:** `POST /api/products/variants/check-availability`

**Request Body:**
```json
{
  "variantIds": ["var1", "var2", "var3"]
}
```

**Response (200):**
```json
{
  "data": [
    {
      "variantId": "var1",
      "availableForSale": true,
      "inventoryQuantity": 50
    }
  ]
}
```

---

## 📁 Categories API

### 1. Get All Categories (Tree Structure)

**Endpoint:** `GET /api/categories`

**Query Parameters:**
```typescript
{
  includeHidden?: boolean;  // Include hidden categories (admin only)
  parentId?: string;        // Get children of specific parent
  level?: number;           // Get categories at specific level
}
```

**Request Example:**
```bash
GET /api/categories
```

**Response (200):**
```json
{
  "data": [
    {
      "id": "cat1",
      "name": "Electronics",
      "slug": "electronics",
      "description": "Electronic products",
      "imageUrl": "https://example.com/cat.jpg",
      "imageAlt": "Electronics category",
      "parentId": null,
      "level": 0,
      "position": 0,
      "isVisible": true,
      "seo": {
        "title": "Electronics",
        "description": "Browse our electronics"
      },
      "children": [
        {
          "id": "cat2",
          "name": "Headphones",
          "slug": "headphones",
          "description": "Audio headphones",
          "parentId": "cat1",
          "level": 1,
          "position": 0,
          "isVisible": true,
          "children": [],
          "productCount": 25
        }
      ],
      "productCount": 120,
      "createdAt": "2026-01-10T00:00:00.000Z"
    }
  ]
}
```

---

### 2. Get Single Category

**Endpoint:** `GET /api/categories/:slug`

**Request Example:**
```bash
GET /api/categories/electronics
```

**Response (200):**
```json
{
  "id": "cat1",
  "name": "Electronics",
  "slug": "electronics",
  "description": "Electronic products and gadgets",
  "imageUrl": "https://example.com/electronics.jpg",
  "imageAlt": "Electronics",
  "parentId": null,
  "level": 0,
  "position": 0,
  "isVisible": true,
  "seo": {
    "title": "Electronics - LUMI Store",
    "description": "Browse our wide selection of electronics"
  },
  "parent": null,
  "children": [ /* Child categories */ ],
  "breadcrumbs": [
    {
      "id": "cat1",
      "name": "Electronics",
      "slug": "electronics"
    }
  ],
  "productCount": 120,
  "createdAt": "2026-01-10T00:00:00.000Z",
  "updatedAt": "2026-01-10T00:00:00.000Z"
}
```

---

### 3. Get Category Products

**Endpoint:** `GET /api/categories/:slug/products`

**Query Parameters:**
```typescript
{
  page?: number;
  limit?: number;
  sort?: string;
  includeChildren?: boolean;  // Include products from child categories
}
```

**Request Example:**
```bash
GET /api/categories/electronics/products?page=1&limit=20&includeChildren=true
```

**Response (200):**
```json
{
  "category": {
    "id": "cat1",
    "name": "Electronics",
    "slug": "electronics"
  },
  "data": [ /* Array of products */ ],
  "pagination": { /* ... */ }
}
```

---

### 4. Create Category (Admin)

**Endpoint:** `POST /api/categories`

**Auth:** Required (Admin/Staff)

**Request Body:**
```json
{
  "name": "New Category",
  "slug": "new-category",  // Auto-generated if not provided
  "description": "Category description",
  "parentId": "parent-cat-id",  // Optional
  "imageUrl": "https://...",
  "imageAlt": "Category image",
  "position": 0,
  "isVisible": true,
  "seo": {
    "title": "SEO Title",
    "description": "SEO Description"
  }
}
```

**Response (201):**
```json
{
  "message": "Category created successfully",
  "category": { /* Full category object */ }
}
```

---

### 5. Update Category (Admin)

**Endpoint:** `PUT /api/categories/:id`

**Auth:** Required (Admin/Staff)

**Request Body:** Same as Create (partial update)

**Response (200):**
```json
{
  "message": "Category updated successfully",
  "category": { /* Updated category */ }
}
```

---

### 6. Delete Category (Admin)

**Endpoint:** `DELETE /api/categories/:id`

**Auth:** Required (Admin)

**Query Parameters:**
```typescript
{
  moveProductsTo?: string;  // Move products to another category
}
```

**Response (200):**
```json
{
  "message": "Category deleted successfully"
}
```

---

### 7. Reorder Categories (Admin)

**Endpoint:** `PUT /api/categories/reorder`

**Auth:** Required (Admin/Staff)

**Request Body:**
```json
{
  "categories": [
    { "id": "cat1", "position": 0 },
    { "id": "cat2", "position": 1 },
    { "id": "cat3", "position": 2 }
  ]
}
```

**Response (200):**
```json
{
  "message": "Categories reordered successfully"
}
```

---

## 🎨 Collections API

### 1. Get All Collections

**Endpoint:** `GET /api/collections`

**Query Parameters:**
```typescript
{
  isFeatured?: boolean;
  isVisible?: boolean;
}
```

**Response (200):**
```json
{
  "data": [
    {
      "id": "col1",
      "title": "Summer Collection",
      "handle": "summer-collection",
      "description": "Hot summer deals",
      "imageUrl": "https://...",
      "imageAlt": "Summer collection",
      "isVisible": true,
      "isFeatured": true,
      "position": 0,
      "path": "/shop/summer-collection",
      "seo": { /* ... */ },
      "productCount": 45,
      "createdAt": "2026-01-10T00:00:00.000Z"
    }
  ]
}
```

---

### 2. Get Single Collection

**Endpoint:** `GET /api/collections/:handle`

**Response (200):**
```json
{
  "id": "col1",
  "title": "Summer Collection",
  "handle": "summer-collection",
  "description": "Hot summer deals and products",
  "imageUrl": "https://...",
  "path": "/shop/summer-collection",
  "seo": { /* ... */ },
  "productCount": 45,
  "createdAt": "2026-01-10T00:00:00.000Z"
}
```

---

### 3. Get Collection Products

**Endpoint:** `GET /api/collections/:handle/products`

**Query Parameters:** Same as Products API

**Response (200):**
```json
{
  "collection": {
    "id": "col1",
    "title": "Summer Collection",
    "handle": "summer-collection"
  },
  "data": [ /* Products */ ],
  "pagination": { /* ... */ }
}
```

---

### 4. Create Collection (Admin)

**Endpoint:** `POST /api/collections`

**Auth:** Required (Admin/Staff)

**Request Body:**
```json
{
  "title": "New Collection",
  "handle": "new-collection",
  "description": "Collection description",
  "imageUrl": "https://...",
  "isVisible": true,
  "isFeatured": false,
  "seo": {
    "title": "SEO Title",
    "description": "SEO Description"
  }
}
```

**Response (201):**
```json
{
  "message": "Collection created successfully",
  "collection": { /* Full collection */ }
}
```

---

### 5. Add Products to Collection (Admin)

**Endpoint:** `POST /api/collections/:id/products`

**Auth:** Required (Admin/Staff)

**Request Body:**
```json
{
  "productIds": ["prod1", "prod2", "prod3"]
}
```

**Response (200):**
```json
{
  "message": "Products added to collection",
  "count": 3
}
```

---

### 6. Remove Products from Collection (Admin)

**Endpoint:** `DELETE /api/collections/:id/products`

**Auth:** Required (Admin/Staff)

**Request Body:**
```json
{
  "productIds": ["prod1", "prod2"]
}
```

**Response (200):**
```json
{
  "message": "Products removed from collection"
}
```

---

### 7. Get Collection By ID (Admin)

**Endpoint:** `GET /api/collections/id/:id`

**Auth:** Required (Admin/Staff)

**Request Example:**
```bash
GET /api/collections/id/col1
```

**Response (200):**
```json
{
  "collection": {
    "id": "col1",
    "title": "Summer Collection",
    "handle": "summer-collection",
    "description": "Hot summer deals",
    "imageUrl": "https://...",
    "imageAlt": "Summer collection",
    "isVisible": true,
    "isFeatured": true,
    "position": 0,
    "seoTitle": "Summer Collection - LUMI",
    "seoDescription": "Browse our summer collection",
    "path": "/shop/summer-collection",
    "productCount": 45,
    "products": [
      {
        "id": "prod1",
        "title": "Product 1",
        "handle": "product-1",
        "images": [
          {
            "url": "https://...",
            "altText": "Product image"
          }
        ],
        "price": "99.99"
      }
    ],
    "createdAt": "2026-01-10T00:00:00.000Z",
    "updatedAt": "2026-01-12T00:00:00.000Z"
  }
}
```

---

### 8. Update Collection (Admin)

**Endpoint:** `PUT /api/collections/:id`

**Auth:** Required (Admin/Staff)

**Request Body:** (Partial update supported)
```json
{
  "title": "Updated Collection Name",
  "handle": "updated-collection",
  "description": "Updated description",
  "imageUrl": "https://...",
  "imageAlt": "Updated image alt",
  "isVisible": false,
  "isFeatured": true,
  "position": 5,
  "seoTitle": "Updated SEO Title",
  "seoDescription": "Updated SEO Description"
}
```

**Response (200):**
```json
{
  "message": "Collection updated successfully",
  "collection": {
    "id": "col1",
    "title": "Updated Collection Name",
    "handle": "updated-collection",
    "description": "Updated description",
    "imageUrl": "https://...",
    "isVisible": false,
    "isFeatured": true,
    "position": 5,
    "path": "/shop/updated-collection",
    "updatedAt": "2026-01-13T00:00:00.000Z"
  }
}
```

---

### 9. Delete Collection (Admin)

**Endpoint:** `DELETE /api/collections/:id`

**Auth:** Required (Admin)

**Request Example:**
```bash
DELETE /api/collections/col1
```

**Response (200):**
```json
{
  "message": "Collection deleted successfully"
}
```

**Note:** Deleting a collection will remove all product associations but will not delete the products themselves.

---

## � Authentication API

### 1. Register

**Endpoint:** `POST /api/auth/register`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe",
  "phone": "0123456789"
}
```

**Response (201):**
```json
{
  "message": "Đăng ký thành công",
  "user": {
    "id": "...",
    "email": "user@example.com",
    "name": "John Doe",
    "emailVerified": false
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 2. Login

**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "message": "Đăng nhập thành công",
  "user": { /* ... */ },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 3. Logout

**Endpoint:** `POST /api/auth/logout`

**Auth:** Required

**Response (200):**
```json
{
  "message": "Đăng xuất thành công"
}
```

---

### 4. Forgot Password

**Endpoint:** `POST /api/auth/forgot-password`

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "message": "Password reset email sent"
}
```

**Note:** Email contains reset link with token valid for 1 hour.

---

### 5. Reset Password

**Endpoint:** `POST /api/auth/reset-password`

**Request Body:**
```json
{
  "token": "reset_token_from_email",
  "newPassword": "NewSecurePass123!"
}
```

**Response (200):**
```json
{
  "message": "Password reset successful"
}
```

---

### 6. Verify Email

**Endpoint:** `POST /api/auth/verify-email`

**Request Body:**
```json
{
  "token": "verification_token_from_email"
}
```

**Response (200):**
```json
{
  "message": "Email verified successfully",
  "user": {
    "id": "...",
    "email": "user@example.com",
    "emailVerified": true
  }
}
```

---

### 7. Resend Verification Email

**Endpoint:** `POST /api/auth/resend-verification`

**Auth:** Required

**Response (200):**
```json
{
  "message": "Verification email sent"
}
```

---

### 8. Refresh Token

**Endpoint:** `POST /api/auth/refresh`

**Auth:** Required

**Response (200):**
```json
{
  "token": "new_jwt_token_here"
}
```

---

### 9. Get Sessions

**Endpoint:** `GET /api/auth/sessions`

**Auth:** Required

**Response (200):**
```json
{
  "sessions": [
    {
      "id": "...",
      "userId": "...",
      "ipAddress": "127.0.0.1",
      "userAgent": "Mozilla/5.0...",
      "createdAt": "2026-01-12T...",
      "expiresAt": "2026-01-19T..."
    }
  ]
}
```

---

### 10. Revoke Session

**Endpoint:** `DELETE /api/auth/sessions/:sessionId`

**Auth:** Required

**Response (200):**
```json
{
  "message": "Session revoked successfully"
}
```

---

### 11. Get Current User

**Endpoint:** `GET /api/auth/me`

**Auth:** Required

**Response (200):**
```json
{
  "id": "...",
  "email": "user@example.com",
  "name": "John Doe",
  "emailVerified": true,
  "role": "CUSTOMER"
}
```

---

## 📄 Pages (CMS) API

### 1. Get All Pages (Admin)

**Endpoint:** `GET /api/pages`

**Auth:** Required (Admin)

**Query Parameters:**
```typescript
{
  page?: number;          // Default: 1
  limit?: number;         // Default: 10
  status?: 'draft' | 'published';
  search?: string;        // Search in title and content
}
```

**Request Example:**
```bash
GET /api/pages?page=1&limit=10&status=published&search=privacy
```

**Response (200):**
```json
{
  "pages": [
    {
      "id": "...",
      "title": "Privacy Policy",
      "handle": "privacy-policy",
      "body": "<h1>Privacy Policy</h1>...",
      "bodySummary": "Summary of privacy policy",
      "status": "published",
      "publishedAt": "2026-01-12T...",
      "seoTitle": "Privacy Policy - LUMI Web",
      "seoDescription": "Read our privacy policy",
      "createdAt": "2026-01-10T...",
      "updatedAt": "2026-01-12T..."
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

---

### 2. Get Page by Handle (Public)

**Endpoint:** `GET /api/pages/:handle`

**Auth:** Optional (returns only published pages without auth)

**Request Example:**
```bash
GET /api/pages/about-us
```

**Response (200):**
```json
{
  "id": "...",
  "title": "About Us",
  "handle": "about-us",
  "body": "<h1>About Our Company</h1><p>...</p>",
  "bodySummary": "Brief summary about us",
  "status": "published",
  "publishedAt": "2026-01-12T...",
  "seoTitle": "About Us - LUMI Web",
  "seoDescription": "Learn more about LUMI Web",
  "createdAt": "2026-01-10T...",
  "updatedAt": "2026-01-12T..."
}
```

**Error (404):**
```json
{
  "message": "Page not found or not published"
}
```

---

### 3. Create Page (Admin)

**Endpoint:** `POST /api/pages`

**Auth:** Required (Admin)

**Request Body:**
```json
{
  "title": "Terms of Service",
  "handle": "terms-of-service",
  "body": "<h1>Terms of Service</h1><p>...</p>",
  "bodySummary": "Summary of our terms",
  "seoTitle": "Terms of Service - LUMI Web",
  "seoDescription": "Read our terms of service",
  "status": "draft"
}
```

**Response (201):**
```json
{
  "id": "...",
  "title": "Terms of Service",
  "handle": "terms-of-service",
  "body": "<h1>Terms of Service</h1><p>...</p>",
  "bodySummary": "Summary of our terms",
  "status": "draft",
  "createdAt": "2026-01-12T...",
  "updatedAt": "2026-01-12T..."
}
```

---

### 4. Update Page (Admin)

**Endpoint:** `PUT /api/pages/:id`

**Auth:** Required (Admin)

**Request Body:** (Partial update supported)
```json
{
  "title": "Updated Title",
  "body": "<h1>Updated Content</h1>",
  "bodySummary": "Updated summary",
  "seoTitle": "Updated SEO Title",
  "seoDescription": "Updated SEO Description"
}
```

**Response (200):**
```json
{
  "message": "Page updated successfully",
  "page": { /* Updated page */ }
}
```

---

### 5. Publish Page (Admin)

**Endpoint:** `PATCH /api/pages/:id/publish`

**Auth:** Required (Admin)

**Response (200):**
```json
{
  "message": "Page published successfully",
  "page": {
    "id": "...",
    "title": "About Us",
    "status": "published",
    "publishedAt": "2026-01-12T..."
  }
}
```

---

### 6. Unpublish Page (Admin)

**Endpoint:** `PATCH /api/pages/:id/unpublish`

**Auth:** Required (Admin)

**Response (200):**
```json
{
  "message": "Page unpublished successfully",
  "page": {
    "id": "...",
    "status": "draft"
  }
}
```

---

### 7. Delete Page (Admin)

**Endpoint:** `DELETE /api/pages/:id`

**Auth:** Required (Admin)

**Response (200):**
```json
{
  "message": "Page deleted successfully"
}
```

---

## ⚙️ Settings API

### 1. Get All Settings (Admin)

**Endpoint:** `GET /api/settings`

**Auth:** Required (Admin)

**Response (200):**
```json
{
  "settings": [
    {
      "id": "...",
      "key": "store_name",
      "value": "LUMI Web Store",
      "type": "string",
      "description": "The display name of the store",
      "createdAt": "2026-01-10T...",
      "updatedAt": "2026-01-12T..."
    },
    {
      "id": "...",
      "key": "max_cart_items",
      "value": "50",
      "type": "number",
      "description": "Maximum items allowed in cart"
    },
    {
      "id": "...",
      "key": "maintenance_mode",
      "value": "false",
      "type": "boolean",
      "description": "Enable/disable maintenance mode"
    },
    {
      "id": "...",
      "key": "social_links",
      "value": "{\"facebook\":\"https://facebook.com/lumiweb\"}",
      "type": "json",
      "description": "Social media links"
    }
  ],
  "settingsObject": {
    "store_name": "LUMI Web Store",
    "max_cart_items": 50,
    "maintenance_mode": false,
    "social_links": {
      "facebook": "https://facebook.com/lumiweb",
      "twitter": "https://twitter.com/lumiweb"
    }
  }
}
```

**Note:** `settingsObject` contains type-parsed values ready to use.

---

### 2. Get Setting by Key (Admin)

**Endpoint:** `GET /api/settings/:key`

**Auth:** Required (Admin)

**Request Example:**
```bash
GET /api/settings/store_name
```

**Response (200):**
```json
{
  "id": "...",
  "key": "store_name",
  "value": "LUMI Web Store",
  "type": "string",
  "parsedValue": "LUMI Web Store",
  "description": "The display name of the store",
  "createdAt": "2026-01-10T...",
  "updatedAt": "2026-01-12T..."
}
```

---

### 3. Create Setting (Admin)

**Endpoint:** `POST /api/settings`

**Auth:** Required (Admin)

**Request Body:**
```json
{
  "key": "items_per_page",
  "value": "20",
  "type": "number",
  "description": "Default number of items per page"
}
```

**Supported Types:**
- `string` - Text values
- `number` - Numeric values (auto-parsed)
- `boolean` - true/false (auto-parsed)
- `json` - JSON objects (auto-parsed)

**Response (201):**
```json
{
  "id": "...",
  "key": "items_per_page",
  "value": "20",
  "type": "number",
  "description": "Default number of items per page",
  "createdAt": "2026-01-12T...",
  "updatedAt": "2026-01-12T..."
}
```

---

### 4. Update Setting (Admin)

**Endpoint:** `PUT /api/settings/:key`

**Auth:** Required (Admin)

**Request Body:**
```json
{
  "value": "30",
  "description": "Updated description"
}
```

**Response (200):**
```json
{
  "message": "Setting updated successfully",
  "setting": { /* Updated setting */ }
}
```

---

### 5. Bulk Update Settings (Admin)

**Endpoint:** `PUT /api/settings/bulk`

**Auth:** Required (Admin)

**Request Body:**
```json
{
  "updates": [
    {
      "key": "store_name",
      "value": "LUMI Web - Official Store"
    },
    {
      "key": "maintenance_mode",
      "value": "true"
    },
    {
      "key": "max_cart_items",
      "value": "100"
    }
  ]
}
```

**Response (200):**
```json
{
  "message": "Settings updated successfully",
  "updated": [
    {
      "key": "store_name",
      "value": "LUMI Web - Official Store"
    },
    {
      "key": "maintenance_mode",
      "value": "true"
    },
    {
      "key": "max_cart_items",
      "value": "100"
    }
  ]
}
```

---

### 6. Delete Setting (Admin)

**Endpoint:** `DELETE /api/settings/:key`

**Auth:** Required (Admin)

**Response (200):**
```json
{
  "message": "Setting deleted successfully"
}
```

---

## �🔍 Filters & Search

### Search Products

**Endpoint:** `GET /api/products/search`

**Query Parameters:**
```typescript
{
  q: string;              // Search query (required)
  page?: number;
  limit?: number;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
}
```

**Request Example:**
```bash
GET /api/products/search?q=wireless&categoryId=electronics&minPrice=50
```

**Response (200):**
```json
{
  "query": "wireless",
  "data": [ /* Matching products */ ],
  "pagination": { /* ... */ },
  "filters": {
    "categories": [
      { "id": "cat1", "name": "Electronics", "count": 15 }
    ],
    "priceRange": {
      "min": 29.99,
      "max": 499.99
    },
    "availableTags": ["wireless", "bluetooth", "audio"]
  }
}
```

---

## 📊 Response Format

### Success Response
```json
{
  "data": { /* ... */ } | [ /* ... */ ],
  "message": "Optional success message",
  "pagination": { /* For list endpoints */ }
}
```

### Error Response
```json
{
  "message": "Error description",
  "error": "Detailed error (dev mode only)",
  "code": "ERROR_CODE"
}
```

### HTTP Status Codes
- `200` OK - Success
- `201` Created - Resource created
- `400` Bad Request - Invalid input
- `401` Unauthorized - Auth required
- `403` Forbidden - Insufficient permissions
- `404` Not Found - Resource not found
- `409` Conflict - Duplicate resource
- `500` Internal Server Error

---

## 🔐 Authentication

All admin endpoints require JWT Bearer token:

```bash
Authorization: Bearer <token>
```

### Role Requirements
- **Public**: Get products, categories, collections
- **Customer**: Same as public
- **Staff**: Create/update products, categories, collections
- **Admin**: All operations including delete

---

## 📝 Notes for Frontend

### 1. Product Images
- `featuredImage`: Main product image
- `images`: Array of all product images
- Images include `thumbhash` for blur placeholder

### 2. Price Display
```typescript
// Format price helper
formatPrice(product.priceRange.minVariantPrice)
// Output: "$199.99"

// Show price range
if (minPrice !== maxPrice) {
  return `${formatPrice(min)} - ${formatPrice(max)}`;
}
```

### 3. Variant Selection
```typescript
// Build selected options from URL or state
const selectedOptions = {
  Color: "Black",
  Size: "M"
};

// Find matching variant
const variant = product.variants.find(v => 
  v.selectedOptions.every(opt => 
    selectedOptions[opt.name] === opt.value
  )
);
```

### 4. Category Breadcrumbs
```typescript
// API returns breadcrumb path
category.breadcrumbs.map(crumb => ({
  label: crumb.name,
  href: `/shop/${crumb.slug}`
}))
```

### 5. Pagination
```typescript
// Build pagination UI
const { page, totalPages, hasNext, hasPrev } = pagination;
```

### 6. SEO
```typescript
// Use SEO fields for metadata
export const metadata = {
  title: product.seo.title || product.title,
  description: product.seo.description || product.description,
};
```

---

## 🚀 Implementation Priority

### Phase 1 (Essential) ✅ COMPLETE
1. ✅ GET /api/products (with filters)
2. ✅ GET /api/products/:handle
3. ✅ GET /api/categories
4. ✅ GET /api/categories/:slug/products
5. ✅ GET /api/collections/:handle/products

### Phase 2 (Admin) ✅ COMPLETE
6. ✅ POST /api/products
7. ✅ PUT /api/products/:id
8. ✅ DELETE /api/products/:id
9. ✅ POST /api/categories
10. ✅ PUT /api/categories/:id

### Phase 3 (Advanced) ✅ COMPLETE
11. ✅ POST /api/products/:id/images
12. ✅ Product search with filters
13. ✅ Variant availability check
14. ✅ Collection management

### Phase 4 (Authentication & CMS) ✅ COMPLETE
15. ✅ Enhanced Authentication (11 endpoints)
   - Password reset flow
   - Email verification
   - Session management
   - Token refresh
16. ✅ Pages CMS (7 endpoints)
   - Create, update, delete pages
   - Publish/unpublish workflow
   - Public access to published pages
17. ✅ Settings Management (6 endpoints)
   - Type-aware settings (string, number, boolean, json)
   - Bulk updates
   - Key-value access

---

## 📧 Email Features

The backend includes a comprehensive email service with branded templates:

### Email Templates
1. **Password Reset** - Sent when user requests password reset
2. **Email Verification** - Sent when new user registers
3. **Welcome Email** - Sent after email verification
4. **Order Confirmation** - Sent after successful order

### Email Configuration

In development mode, emails are logged to console. For production, configure SMTP:

```env
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
SMTP_FROM="LUMI Web <noreply@lumiweb.com>"
FRONTEND_URL="http://localhost:3000"
```

### Email Branding
- All templates use brand purple color (#1800ad)
- Responsive HTML templates
- Professional styling

---

**Last Updated:** January 12, 2026
