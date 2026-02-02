# 🔄 Migration Guide: MongoDB → Prisma + PostgreSQL

## ✅ Đã Hoàn Thành

### 1. **Cài đặt Prisma**
```bash
npm install @prisma/client
npm install -D prisma
```

### 2. **Cấu trúc mới**
```
backend/
├── prisma/
│   ├── schema.prisma          # Schema database
│   └── migrations/            # Migration files
├── generated/
│   └── prisma/                # Generated Prisma Client
├── src/
│   ├── config/
│   │   ├── db.js             # ❌ Không dùng (MongoDB)
│   │   └── prisma.js         # ✅ Mới (Prisma)
│   ├── models/
│   │   └── User.js           # ❌ Không dùng (Mongoose)
│   ├── controllers/
│   │   ├── authControllers.js    # ✅ Đã update
│   │   └── usersControllers.js   # ✅ Đã update
│   ├── middlewares/
│   │   └── auth.js           # ✅ Đã update
│   └── server.js             # ✅ Đã update
```

### 3. **Những gì đã thay đổi**

#### ❌ **Trước (Mongoose)**
```javascript
import User from "../models/User.js";

const user = await User.findOne({ email });
const users = await User.find();
const newUser = new User({ email, password });
await newUser.save();
```

#### ✅ **Sau (Prisma)**
```javascript
import prisma from "../config/db.js";

const user = await prisma.user.findUnique({ where: { email } });
const users = await prisma.user.findMany();
const newUser = await prisma.user.create({ data: { email, password } });
```

## 🚀 Các Bước Setup

### Bước 1: Cấu hình Database
Cập nhật file `.env`:
```env
# PostgreSQL Connection
DATABASE_URL="postgresql://username:password@localhost:5432/lumi_db?schema=public"

# Hoặc sử dụng URL từ cloud provider như Supabase, Railway, Neon...
# DATABASE_URL="postgresql://user:pass@db.provider.com:5432/dbname"

# JWT
JWT_SECRET="your-super-secret-key"
JWT_EXPIRES_IN="7d"

# Server
PORT=5001
NODE_ENV="development"
```

### Bước 2: Generate Prisma Client
```bash
npm run prisma:generate
```

### Bước 3: Chạy Migration (Tạo tables)
```bash
npm run prisma:migrate
```

Lệnh này sẽ:
- Tạo database nếu chưa tồn tại
- Tạo tất cả tables theo schema
- Tạo migration file

### Bước 4: (Optional) Seed dữ liệu mẫu
```bash
npm run prisma:seed
```

### Bước 5: Khởi động server
```bash
npm run dev
```

## 📝 Những thay đổi trong Controllers

### **authControllers.js**

#### Register
```javascript
// ✅ Prisma
const user = await prisma.user.create({
    data: {
        email,
        name,
        password: hashedPassword,
        role: 'CUSTOMER',
        status: 'ACTIVE'
    }
});
```

#### Login
```javascript
// ✅ Prisma - select specific fields
const user = await prisma.user.findUnique({
    where: { email },
    select: {
        id: true,
        email: true,
        password: true,
        status: true,
        role: true
    }
});

// Check status
if (user.status !== 'ACTIVE') {
    return res.status(403).json({ message: 'Tài khoản bị khóa' });
}
```

### **usersControllers.js**

#### Get All Users (với pagination)
```javascript
// ✅ Prisma
const [users, total] = await Promise.all([
    prisma.user.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { /* fields */ }
    }),
    prisma.user.count()
]);
```

#### Update User
```javascript
// ✅ Prisma
const updatedUser = await prisma.user.update({
    where: { id },
    data: {
        name,
        email,
        phone
    }
});
```

#### Soft Delete
```javascript
// ✅ Prisma
await prisma.user.update({
    where: { id },
    data: { status: 'INACTIVE' }
});
```

### **auth.js (Middleware)**
```javascript
// ✅ Prisma - Verify user từ database
const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: {
        id: true,
        email: true,
        role: true,
        status: true
    }
});

if (user.status !== 'ACTIVE') {
    return res.status(403).json({ message: 'Tài khoản bị khóa' });
}
```

## 🎯 API Endpoints

### Authentication
```bash
# Đăng ký
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "123456"
}

# Đăng nhập
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "123456"
}

# Lấy thông tin user hiện tại
GET /api/auth/me
Headers: Authorization: Bearer <token>
```

### Users (Protected)
```bash
# Lấy danh sách users (pagination)
GET /api/users?page=1&limit=10
Headers: Authorization: Bearer <token>

# Lấy user theo ID
GET /api/users/:id
Headers: Authorization: Bearer <token>

# Tạo user (Admin only)
POST /api/users
Headers: Authorization: Bearer <token>
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "123456",
  "role": "CUSTOMER"
}

# Cập nhật user (Admin only)
PATCH /api/users/:id
Headers: Authorization: Bearer <token>
{
  "name": "Updated Name"
}

# Soft delete (Admin only)
DELETE /api/users/:id
Headers: Authorization: Bearer <token>

# Hard delete (Admin only)
DELETE /api/users/:id/hard
Headers: Authorization: Bearer <token>
```

## 🛠️ Prisma Commands

```bash
# Generate Prisma Client sau khi thay đổi schema
npm run prisma:generate

# Tạo migration mới
npm run prisma:migrate

# Mở Prisma Studio (GUI database)
npm run prisma:studio

# Seed dữ liệu
npm run prisma:seed

# Reset database (xóa tất cả data)
npm run prisma:reset
```

## 🔐 Role-Based Access Control

### Roles
- `CUSTOMER` - Người dùng thường
- `STAFF` - Nhân viên
- `ADMIN` - Quản trị viên

### Sử dụng middleware `authorize`
```javascript
import { protect, authorize } from "../middlewares/auth.js";

// Chỉ admin
router.delete("/:id", protect, authorize('ADMIN'), deleteUser);

// Admin hoặc Staff
router.post("/", protect, authorize('ADMIN', 'STAFF'), createUser);
```

## 📊 User Model (Prisma Schema)

```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  password      String
  phone         String?
  emailVerified DateTime?
  avatar        String?
  
  role          UserRole  @default(CUSTOMER)
  status        UserStatus @default(ACTIVE)
  
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  // Relations
  addresses     Address[]
  carts         Cart[]
  orders        Order[]
  reviews       Review[]
  wishlist      WishlistItem[]
  sessions      Session[]
}

enum UserRole {
  CUSTOMER
  ADMIN
  STAFF
}

enum UserStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
}
```

## ⚠️ Lưu ý

1. **Không dùng Mongoose** - Đã chuyển hoàn toàn sang Prisma
2. **Password hashing** - Sử dụng bcryptjs (giữ nguyên)
3. **JWT** - Giữ nguyên logic
4. **Soft Delete** - User không bị xóa vĩnh viễn, chỉ đổi status
5. **Pagination** - Đã thêm cho GET /api/users
6. **Error Handling** - Đã cải thiện với HTTP status codes chuẩn

## 🎓 So sánh Mongoose vs Prisma

| Tính năng | Mongoose | Prisma |
|-----------|----------|--------|
| Database | MongoDB | PostgreSQL, MySQL, SQLite, SQL Server |
| Type Safety | ❌ Yếu | ✅ Rất mạnh (TypeScript) |
| Schema | JavaScript | Prisma Schema Language |
| Queries | `findOne()`, `find()` | `findUnique()`, `findMany()` |
| Relations | Refs & Populate | Native Relations |
| Migrations | ❌ Không có | ✅ Built-in |
| Studio GUI | ❌ | ✅ Có |

## 🔥 Next Steps

1. ✅ Setup PostgreSQL database
2. ✅ Cấu hình DATABASE_URL
3. ✅ Run migrations
4. ✅ Test API endpoints
5. ⏳ Implement Tasks module (nếu cần)
6. ⏳ Add validation middleware
7. ⏳ Add rate limiting
8. ⏳ Setup logging

## 📚 Tài liệu tham khảo

- [Prisma Documentation](https://www.prisma.io/docs)
- [Prisma Migrate](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [Prisma Client API](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
