# LUMI Web - E-commerce Backend API

Backend REST API cho hệ thống e-commerce LUMI Web được xây dựng với Node.js, Express, và Prisma ORM.

## 🚀 Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Validation**: Express Validator (coming soon)
- **File Upload**: Multer (coming soon)

## 📁 Cấu Trúc Dự Án

```
backend/
├── prisma/
│   ├── schema.prisma      # Database schema
│   ├── seed.js           # Database seeder
│   └── migrations/       # Database migrations
├── src/
│   ├── config/
│   │   ├── db.js         # Database configuration
│   │   └── prisma.js     # Prisma client
│   ├── controllers/
│   │   ├── authControllers.js
│   │   └── usersControllers.js
│   ├── middlewares/
│   │   └── auth.js       # JWT authentication middleware
│   ├── routes/
│   │   ├── authRouters.js
│   │   └── usersRouters.js
│   └── server.js         # Entry point
├── .env                  # Environment variables
├── .env.example          # Environment template
└── package.json
```

## 🎯 Modules Đã Triển Khai

### ✅ User & Authentication (100%)
- User registration
- User login
- JWT authentication
- User CRUD operations
- Soft delete & Hard delete
- Role-based access control (CUSTOMER, ADMIN, STAFF)

### 🚧 Đang Phát Triển
- Products Management
- Categories & Collections
- Shopping Cart
- Orders & Payments
- Product Reviews
- Wishlist
- Address Management
- CMS Pages
- Settings

## 🔑 API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Đăng ký user mới | ❌ |
| POST | `/login` | Đăng nhập | ❌ |
| GET | `/me` | Lấy thông tin user hiện tại | ✅ |

### Users (`/api/users`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Lấy danh sách users (pagination) | ✅ Admin |
| POST | `/` | Tạo user mới | ✅ Admin |
| GET | `/:id` | Lấy thông tin user theo ID | ✅ Admin |
| PUT | `/:id` | Cập nhật thông tin user | ✅ Admin |
| DELETE | `/:id` | Xóa user (soft delete) | ✅ Admin |
| DELETE | `/:id/hard` | Xóa user vĩnh viễn | ✅ Admin |

## 📝 Request & Response Examples

### Register
```bash
POST /api/auth/register
Content-Type: application/json

{
  "name": "Nguyen Van A",
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (201)**:
```json
{
  "message": "Đăng ký thành công",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clxxx123",
    "email": "user@example.com",
    "name": "Nguyen Van A",
    "role": "CUSTOMER",
    "status": "ACTIVE",
    "createdAt": "2026-01-10T00:00:00.000Z"
  }
}
```

### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200)**:
```json
{
  "message": "Đăng nhập thành công",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clxxx123",
    "email": "user@example.com",
    "name": "Nguyen Van A",
    "role": "CUSTOMER",
    "status": "ACTIVE"
  }
}
```

### Get Users (Admin)
```bash
GET /api/users?page=1&limit=10
Authorization: Bearer <token>
```

**Response (200)**:
```json
{
  "data": [
    {
      "id": "clxxx123",
      "email": "user@example.com",
      "name": "Nguyen Van A",
      "phone": null,
      "avatar": null,
      "role": "CUSTOMER",
      "status": "ACTIVE",
      "emailVerified": null,
      "createdAt": "2026-01-10T00:00:00.000Z",
      "updatedAt": "2026-01-10T00:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

## 🔒 Authentication

API sử dụng JWT Bearer token authentication. Để sử dụng các endpoint yêu cầu authentication:

1. Đăng nhập để nhận token
2. Thêm token vào header:
   ```
   Authorization: Bearer <your-token>
   ```

## 🗄️ Database Schema

Xem chi tiết schema tại [prisma/schema.prisma](prisma/schema.prisma)

### Core Models:
- **User**: Quản lý người dùng và authentication
- **Product**: Sản phẩm và variants
- **Category**: Danh mục sản phẩm (hierarchical)
- **Collection**: Bộ sưu tập sản phẩm
- **Cart**: Giỏ hàng (user & guest)
- **Order**: Đơn hàng
- **Review**: Đánh giá sản phẩm
- **Address**: Địa chỉ giao hàng
- **Wishlist**: Danh sách yêu thích
- **Page**: Trang CMS
- **Setting**: Cấu hình hệ thống

## 🛠️ Development

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- npm hoặc yarn

### Setup
Xem chi tiết tại [SETUP.md](SETUP.md)

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env

# Run migrations
npx prisma migrate dev

# Seed database
npx prisma db seed

# Start development server
npm run dev
```

## 📚 Scripts

```bash
npm run dev          # Start development server with nodemon
npm start            # Start production server
npm run migrate      # Run database migrations
npm run seed         # Seed database with sample data
npm run studio       # Open Prisma Studio
npm run generate     # Generate Prisma Client
```

## 🌍 Environment Variables

Xem file [.env.example](.env.example) để biết các biến môi trường cần thiết.

## 📄 License

MIT License - Copyright (c) 2026 LUMI Web

## 👥 Contributors

- Backend Team

## 📞 Support

Để được hỗ trợ, vui lòng liên hệ team development.
