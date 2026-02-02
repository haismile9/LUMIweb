# LUMI Web - System Architecture & Design

## 🏗️ Kiến Trúc Hệ Thống

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js)                       │
│                  React + TailwindCSS + ShadcnUI             │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          │ HTTPS/REST API
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                   Backend API (Express.js)                   │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │    Routes    │  │ Middlewares  │  │ Controllers  │     │
│  │              │  │              │  │              │     │
│  │ - Auth       │  │ - JWT Auth   │  │ - Auth       │     │
│  │ - Users      │  │ - Validation │  │ - Users      │     │
│  │ - Products   │  │ - Error      │  │ - Products   │     │
│  │ - Orders     │  │ - Upload     │  │ - Orders     │     │
│  │ - ...        │  │ - ...        │  │ - ...        │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Prisma ORM (Data Layer)                 │  │
│  └──────────────────────┬───────────────────────────────┘  │
└─────────────────────────┼───────────────────────────────────┘
                          │
                          │ SQL Queries
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                   PostgreSQL Database                        │
│                                                              │
│  Tables: users, products, orders, categories, etc.          │
└──────────────────────────────────────────────────────────────┘
```

## 🎨 Mô Hình MVC (Modified)

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │ HTTP Request
       │
┌──────▼──────────────────────────────────────────┐
│                  Routes Layer                    │
│  - Định nghĩa endpoints                         │
│  - Map requests đến controllers                  │
└──────┬──────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────┐
│              Middlewares Layer                   │
│  - Authentication (JWT)                          │
│  - Authorization (Role-based)                    │
│  - Validation                                    │
│  - Error Handling                                │
└──────┬──────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────┐
│              Controllers Layer                   │
│  - Business Logic                                │
│  - Request/Response Handling                     │
│  - Data Validation                               │
└──────┬──────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────┐
│           Prisma ORM (Service Layer)            │
│  - Database Queries                              │
│  - Transaction Management                        │
│  - Type Safety                                   │
└──────┬──────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────┐
│              PostgreSQL Database                 │
└──────────────────────────────────────────────────┘
```

## 📊 Database Design

### Entity Relationship Overview

```
User ──────┐
│          │
├─── has many ──> Address
├─── has many ──> Cart
├─── has many ──> Order
├─── has many ──> Review
├─── has many ──> WishlistItem
└─── has many ──> Session

Product ───┐
│          │
├─── belongs to ──> Category
├─── has many ──> ProductVariant
├─── has many ──> ProductOption
├─── has many ──> ProductImage
├─── has many ──> Review
├─── has many ──> CartItem
├─── has many ──> OrderItem
├─── has many ──> WishlistItem
└─── belongs to many ──> Collection (via CollectionProduct)

Order ─────┐
│          │
├─── belongs to ──> User
├─── has many ──> OrderItem
├─── has one ──> Address (shipping)
└─── has one ──> Address (billing)

Cart ──────┐
│          │
├─── belongs to ──> User (optional, for guests)
└─── has many ──> CartItem

Collection ┐
│          │
└─── has many ──> CollectionProduct ──> Product
```

### Core Database Tables

#### 1. **users**
- Lưu trữ thông tin người dùng
- Role: CUSTOMER, ADMIN, STAFF
- Status: ACTIVE, INACTIVE, SUSPENDED
- Relations: addresses, carts, orders, reviews, wishlist, sessions

#### 2. **products**
- Sản phẩm chính
- Status: ACTIVE, DRAFT, ARCHIVED
- SEO metadata
- Relations: variants, options, images, collections, reviews

#### 3. **product_variants**
- Biến thể sản phẩm (color, size, etc.)
- Pricing, inventory management
- selectedOptions stored as JSON

#### 4. **categories**
- Hierarchical structure (parent/children)
- SEO optimization
- Position ordering

#### 5. **orders**
- OrderStatus: PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED
- PaymentStatus: PENDING, PAID, FAILED, REFUNDED
- FulfillmentStatus: UNFULFILLED, FULFILLED

#### 6. **carts**
- Guest cart support (sessionId)
- Discount codes
- Auto-expiry

## 🔐 Authentication & Authorization

### JWT Flow

```
┌──────────┐                          ┌──────────┐
│  Client  │                          │  Server  │
└────┬─────┘                          └────┬─────┘
     │                                     │
     │  POST /auth/login                   │
     │  {email, password}                  │
     ├────────────────────────────────────►│
     │                                     │
     │                                     │ 1. Validate credentials
     │                                     │ 2. Generate JWT token
     │                                     │
     │  {token, user}                      │
     │◄────────────────────────────────────┤
     │                                     │
     │  GET /api/protected                 │
     │  Authorization: Bearer <token>      │
     ├────────────────────────────────────►│
     │                                     │
     │                                     │ 1. Verify JWT
     │                                     │ 2. Extract user info
     │                                     │ 3. Check authorization
     │                                     │
     │  {data}                             │
     │◄────────────────────────────────────┤
     │                                     │
```

### Role-Based Access Control (RBAC)

```javascript
// User Roles
CUSTOMER  -> Normal user, can browse, order
STAFF     -> Can manage products, orders
ADMIN     -> Full system access
```

### Middleware Chain

```
Request → CORS → JSON Parser → JWT Auth → Role Check → Controller → Response
```

## 🔄 Data Flow Examples

### 1. User Registration Flow

```
Client                     Server                    Database
  │                          │                          │
  ├─ POST /auth/register ───►│                          │
  │  {name, email, password} │                          │
  │                          │                          │
  │                          ├─ Validate input          │
  │                          ├─ Check email exists ────►│
  │                          │◄─ Query result ──────────┤
  │                          │                          │
  │                          ├─ Hash password           │
  │                          ├─ Create user ───────────►│
  │                          │◄─ New user ──────────────┤
  │                          │                          │
  │                          ├─ Generate JWT            │
  │◄─ {token, user} ─────────┤                          │
  │                          │                          │
```

### 2. Product Purchase Flow (Future)

```
1. User adds product to cart
2. Cart calculates total (subtotal + shipping + tax - discount)
3. User proceeds to checkout
4. User provides shipping address
5. User selects payment method
6. Order created (status: PENDING)
7. Payment processed
8. Order status updated (PAID, CONFIRMED)
9. Inventory updated
10. Email notification sent
11. Order fulfillment begins
```

### 3. Product Listing with Filters (Future)

```
GET /api/products?category=electronics&minPrice=100&maxPrice=1000&page=1

1. Parse query parameters
2. Build Prisma query with filters
3. Include relations (variants, images, category)
4. Calculate pagination
5. Return paginated results with metadata
```

## 📦 Module Dependencies

```
┌─────────────────────────────────────────┐
│           Core Modules                   │
│                                          │
│  - express                               │
│  - @prisma/client                        │
│  - bcryptjs                              │
│  - jsonwebtoken                          │
│  - dotenv                                │
│  - cors                                  │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│         Future Additions                 │
│                                          │
│  - multer (file upload)                  │
│  - express-validator (validation)        │
│  - nodemailer (emails)                   │
│  - stripe/paypal (payments)              │
│  - sharp (image processing)              │
│  - redis (caching)                       │
└─────────────────────────────────────────┘
```

## 🎯 API Design Principles

### 1. RESTful Convention
- GET: Retrieve resources
- POST: Create resources
- PUT/PATCH: Update resources
- DELETE: Remove resources

### 2. Response Structure
```json
// Success Response
{
  "data": {...},
  "message": "Success message",
  "pagination": {...}  // For list endpoints
}

// Error Response
{
  "message": "Error description",
  "error": "Detailed error (dev mode only)"
}
```

### 3. HTTP Status Codes
- 200: OK (Success)
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error

### 4. Pagination
```
GET /api/products?page=1&limit=20

Response:
{
  "data": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5
  }
}
```

## 🔒 Security Measures

### Implemented
- ✅ Password hashing with bcrypt (10 rounds)
- ✅ JWT token authentication
- ✅ CORS configuration
- ✅ Environment variables for secrets
- ✅ SQL Injection protection (Prisma ORM)

### To Implement
- ⏳ Rate limiting
- ⏳ Input validation & sanitization
- ⏳ CSRF protection
- ⏳ XSS prevention
- ⏳ Helmet.js for security headers
- ⏳ Request size limits
- ⏳ API key rotation
- ⏳ Audit logging

## 📈 Performance Optimization

### Database Level
- Indexes on frequently queried fields
- Pagination for large datasets
- Efficient relations loading (select specific fields)
- Connection pooling

### Application Level
- Response caching (future: Redis)
- Lazy loading
- Batch operations
- CDN for static assets (images)

## 🧪 Testing Strategy (Future)

```
┌─────────────────────────┐
│    Unit Tests           │  - Individual functions
│    (Jest)               │  - Controllers, utils
└─────────────────────────┘

┌─────────────────────────┐
│  Integration Tests      │  - API endpoints
│  (Supertest)            │  - Database operations
└─────────────────────────┘

┌─────────────────────────┐
│    E2E Tests            │  - User flows
│    (Cypress/Playwright) │  - Complete scenarios
└─────────────────────────┘
```

## 🚀 Deployment Architecture

```
┌──────────────────────────────────────────┐
│           Load Balancer                   │
└─────────────┬────────────────────────────┘
              │
    ┌─────────┴─────────┐
    │                   │
┌───▼───────┐    ┌──────▼──────┐
│  Server 1 │    │  Server 2   │
│ (Node.js) │    │  (Node.js)  │
└─────┬─────┘    └──────┬──────┘
      │                 │
      └────────┬────────┘
               │
        ┌──────▼──────┐
        │  PostgreSQL │
        │  (Primary)  │
        └──────┬──────┘
               │
        ┌──────▼──────┐
        │  PostgreSQL │
        │  (Replica)  │
        └─────────────┘
```

## 📝 Logging & Monitoring

### Logging Levels
- ERROR: Critical errors
- WARN: Warning messages
- INFO: General information
- DEBUG: Debug information (dev only)

### Metrics to Track
- Request rate
- Response time
- Error rate
- Database query performance
- Memory usage
- CPU usage

## 🔮 Future Enhancements

1. **Microservices Architecture**
   - Separate services for products, orders, payments
   - Message queue (RabbitMQ/Kafka)
   
2. **Real-time Features**
   - WebSocket for live notifications
   - Order tracking updates
   
3. **Advanced Search**
   - Elasticsearch integration
   - Full-text search
   - Faceted search
   
4. **Analytics**
   - User behavior tracking
   - Sales analytics dashboard
   - Inventory forecasting

5. **Mobile App**
   - GraphQL API
   - React Native app
