# LUMI Web - System Architecture

## Tổng quan

Hệ thống LUMI Web là nền tảng e-commerce full-stack với kiến trúc tách biệt giữa frontend client, admin dashboard, và backend API. Thiết kế này tối ưu hóa hiệu suất, trải nghiệm phát triển, và khả năng mở rộng.

## Kiến trúc Hệ thống

### Các Thành phần Chính

```
┌─────────────────────────────────────────────────┐
│                   Internet                       │
└────────────┬────────────────────┬────────────────┘
             │                    │
    ┌────────▼────────┐  ┌────────▼────────┐
    │   Client App    │  │   Admin App     │
    │   (Next.js)     │  │   (React SPA)   │
    │   Port: 3000    │  │   Port: 3001    │
    └────────┬────────┘  └────────┬────────┘
             │                    │
             └────────┬───────────┘
                      │
             ┌────────▼────────┐
             │   Backend API   │
             │   (Express)     │
             │   Port: 5002    │
             └────────┬────────┘
                      │
             ┌────────▼────────┐
             │   PostgreSQL    │
             │   Database      │
             └─────────────────┘
```

## 1. Frontend (Next.js) - Client/Shop

### Thông tin cơ bản
- **Port:** 3000
- **Framework:** Next.js 15
- **Rendering:** SSR/SSG/ISR + RSC (React Server Components)
- **Target:** Khách hàng / Public users

### Công nghệ Stack
- Next.js 15 (App Router)
- React Server Components
- Server Actions
- Incremental Static Regeneration (ISR)
- Image optimization
- SEO optimization
- Redux Persist

### Tính năng chính
- ✅ Trang chủ với sản phẩm nổi bật
- ✅ Danh sách sản phẩm với filters & pagination
- ✅ Chi tiết sản phẩm (SEO-friendly URLs)
- ✅ Giỏ hàng & Checkout
- ✅ Tài khoản khách hàng
- ✅ Đánh giá sản phẩm
- ✅ Theo dõi đơn hàng
- ✅ Wishlist
- ✅ CMS Pages (About, Terms, Privacy)

### Đặc điểm
- SEO-friendly với SSR/SSG
- Incremental Static Regeneration (ISR)
- Image optimization tự động
- Server-side caching
- Fast page loads
- Metadata API cho SEO

### Development
```bash
cd frontend
npm run dev
# → http://localhost:3000
```

### Lý do dùng Next.js
- SEO tốt nhất cho trang thương mại điện tử
- SSR/SSG cho tốc độ load nhanh
- ISR để cập nhật sản phẩm tự động
- Image optimization tích hợp
- Route handlers cho API integration

---

## 2. Admin (React SPA) - Dashboard

### Thông tin cơ bản
- **Port:** 3001
- **Framework:** React 18 + Vite
- **Rendering:** CSR (Client-side rendering)
- **Target:** Admin/Staff nội bộ

### Công nghệ Stack
- React 18
- Vite 5 (build tool siêu nhanh)
- React Router v6
- Redux Toolkit
- Shadcn UI
- Tailwind CSS
- Lucide Icons
- Sonner (toast notifications)

### Tính năng chính
- ✅ Dashboard thống kê
- ✅ Quản lý sản phẩm (CRUD)
- ✅ Quản lý đơn hàng
- ✅ Quản lý người dùng
- ✅ Quản lý trang CMS
- ✅ Cài đặt hệ thống
- 🔄 Analytics & Reports (đang phát triển)

### Đặc điểm
- Fast development với HMR (<100ms)
- Không cần SEO
- Interactive UX cao
- Build nhanh (Vite)
- Tách biệt hoàn toàn với client
- Bundle size nhỏ

### Development
```bash
cd admin
npm run dev
# → http://localhost:3001
```

### Build Production
```bash
cd admin
npm run build
# Output: dist/ (static files)
```

### Lý do dùng React SPA
- Không cần SEO (admin nội bộ)
- Build cực nhanh với Vite
- Hot Module Replacement (HMR) tức thì
- Trải nghiệm mượt mà (SPA)
- Dễ deploy (static files)
- Tập trung vào interactivity

---

## 3. Backend (Express API)

### Thông tin cơ bản
- **Port:** 5002
- **Framework:** Node.js + Express
- **Database:** PostgreSQL + Prisma ORM
- **Target:** API chung cho cả client và admin

### Công nghệ Stack
- Node.js 18+
- Express.js
- Prisma ORM
- PostgreSQL 14+
- JWT authentication
- Multer (file upload)
- AWS S3 (image storage)
- bcryptjs (password hashing)
- CORS enabled

### API Modules
- **Authentication** (`/api/auth`) - Register, Login, JWT
- **Products** (`/api/products`) - CRUD, filters, search
- **Categories** (`/api/categories`) - Product categorization
- **Collections** (`/api/collections`) - Product collections
- **Orders** (`/api/orders`) - Order management
- **Cart** (`/api/cart`) - Shopping cart operations
- **Users** (`/api/users`) - User management
- **Reviews** (`/api/reviews`) - Product reviews
- **Wishlist** (`/api/wishlist`) - User wishlists
- **Addresses** (`/api/addresses`) - Shipping addresses
- **Pages** (`/api/pages`) - CMS pages
- **Settings** (`/api/settings`) - System settings

### Development
```bash
cd backend
npm run dev
# → http://localhost:5002
```

### Database
```bash
# Run migrations
npx prisma migrate dev

# Seed database
npm run seed

# Prisma Studio
npx prisma studio
```

---

## Cấu trúc Thư mục

```
LUMIweb/
├── frontend/          # Next.js App (Client/Shop)
│   ├── app/           # Next.js App Router
│   │   ├── (shop)/    # Shop layout group
│   │   ├── product/   # Product pages
│   │   ├── checkout/  # Checkout flow
│   │   ├── account/   # Customer account
│   │   └── pages/     # CMS pages
│   ├── components/    # UI components
│   ├── lib/           # Utilities, API clients
│   ├── store/         # Redux store
│   └── package.json
│
├── admin/             # React SPA (Admin Dashboard)
│   ├── src/
│   │   ├── pages/     # Admin pages
│   │   │   ├── products/
│   │   │   ├── orders/
│   │   │   ├── users/
│   │   │   └── settings/
│   │   ├── layouts/   # Admin layouts
│   │   ├── components/# UI components (shadcn)
│   │   ├── store/     # Redux store
│   │   └── lib/       # Utilities
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
│
├── backend/           # Node.js + Express API
│   ├── src/
│   │   ├── controllers/  # API Controllers
│   │   ├── routes/       # API Routes
│   │   ├── middlewares/  # Auth, validation
│   │   ├── services/     # Business logic
│   │   ├── models/       # Data models
│   │   └── config/       # Configuration
│   ├── prisma/
│   │   ├── schema.prisma # Database schema
│   │   ├── migrations/   # DB migrations
│   │   └── seed.js       # Seed data
│   └── package.json
│
└── docs/              # Documentation
    ├── ARCHITECTURE.md
    └── history/       # Historical docs
```

---

## So sánh Frontend vs Admin

| Tính năng | Frontend (Next.js) | Admin (React SPA) |
|-----------|-------------------|-------------------|
| **Framework** | Next.js 15 | React 18 + Vite |
| **Rendering** | SSR/SSG/ISR | CSR (Client-side) |
| **SEO** | ✅ Quan trọng | ❌ Không cần |
| **Build Tool** | Turbopack | Vite |
| **HMR Speed** | ~1-2s | ⚡ <100ms |
| **Bundle Size** | Lớn hơn | Nhỏ hơn |
| **Target Users** | Khách hàng | Admin/Staff |
| **Auth Storage** | Redux Persist | localStorage |
| **Deploy** | Vercel/Node | Static host |
| **Learning Curve** | Cao hơn | Dễ hơn |

---

## Development Workflow

### Start toàn bộ hệ thống

```bash
# Terminal 1: Backend
cd backend
npm run dev
# → http://localhost:5002

# Terminal 2: Frontend (Client)
cd frontend
npm run dev
# → http://localhost:3000

# Terminal 3: Admin Dashboard
cd admin
npm run dev
# → http://localhost:3001
```

### Phát triển tính năng mới

**Cho khách hàng (Frontend)**:
```bash
cd frontend
npm run dev
# Tạo pages trong app/
# Sử dụng Server Components khi có thể
# Tối ưu SEO metadata
```

**Cho admin (Admin SPA)**:
```bash
cd admin
npm run dev
# Tạo pages trong src/pages/
# Sử dụng React Router
# Không cần lo SEO
```

---

## Authentication Flow

### Client (Frontend)
```
User login → Backend API → JWT token
  ↓
Redux Persist (localStorage)
  ↓
Tự động gửi kèm mọi request
  ↓
Protected routes (Server Components)
```

### Admin (Dashboard)
```
Admin login → Backend API → Kiểm tra role ADMIN
  ↓
JWT token → Redux + localStorage
  ↓
Admin routes protected by role
  ↓
Tự động gửi kèm mọi API request
```

### Backend Authentication
```typescript
// JWT middleware
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};
```

---

## API Integration

### Frontend (Next.js)
```typescript
// lib/shopify/backend-api.ts
const backendAPI = {
  async getProducts(params) {
    const response = await fetch(`${API_URL}/products`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    return response.json();
  }
}

// Server Component
async function ProductsPage() {
  const products = await backendAPI.getProducts();
  return <ProductList products={products} />;
}
```

### Admin (React SPA)
```typescript
// lib/api.ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
});

// Interceptor
api.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Usage
const { data } = await api.get('/products');
```

---

## Deployment Strategy

### Frontend (Client)
- **Platform:** Vercel (khuyến nghị) / Netlify
- **Build:** `npm run build`
- **Features:** 
  - Automatic SSR
  - Edge caching
  - Image optimization
  - ISR revalidation

### Admin (Dashboard)
- **Platform:** Netlify / Vercel / Nginx / S3 + CloudFront
- **Build:** `npm run build`
- **Output:** Static files trong `dist/`
- **Serve:** Bất kỳ static file server nào

### Backend (API)
- **Platform:** Railway / Render / VPS / Docker
- **Port:** 5002 (hoặc theo env)
- **Database:** PostgreSQL (managed service khuyến nghị)

### Production URLs

Example setup:
- Client: https://lumi.com
- Admin: https://admin.lumi.com
- API: https://api.lumi.com

---

## Environment Variables

### Frontend (.env.local)
```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:5002/api
NEXT_PUBLIC_BACKEND_API_URL=http://127.0.0.1:5002/api
```

### Admin (.env)
```bash
VITE_API_URL=http://127.0.0.1:5002/api
```

### Backend (.env)
```bash
PORT=5002
DATABASE_URL="postgresql://user:password@localhost:5432/lumidb"
JWT_SECRET=your_jwt_secret_key
CORS_ORIGIN=http://localhost:3000,http://localhost:3001
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=lumi-images
```

---

## Benefits của Kiến trúc này

### ✅ Performance
- **Client**: SEO tối ưu, SSR/SSG, ISR, fast page loads
- **Admin**: HMR tức thì (<100ms), build nhanh

### ✅ Security
- Admin tách biệt, không expose trong client bundle
- Khác authentication context
- Role-based access control
- JWT token authentication

### ✅ Developer Experience
- **Frontend**: Next.js cho SEO & complex features
- **Admin**: React SPA đơn giản, dễ maintain
- Build time nhanh cho mỗi app
- Hot reload cực nhanh
- Developer có thể work độc lập

### ✅ Scalability
- Deploy riêng biệt
- Scale độc lập theo nhu cầu
- Tách biệt hoàn toàn giữa client và admin
- API stateless, dễ scale horizontal

### ✅ Maintenance
- Code organization rõ ràng theo domain
- Concerns tách biệt hoàn toàn
- Dễ onboard developer mới
- Testing dễ dàng hơn
- Hotfix dễ dàng cho từng phần

---

## Tính năng đã triển khai

### ✅ Frontend (Client)
- [x] Trang chủ với ISR
- [x] Shop với pagination & filters
- [x] Chi tiết sản phẩm (dynamic routes)
- [x] Giỏ hàng (Redux + Backend sync)
- [x] Checkout flow hoàn chỉnh
- [x] Tài khoản khách hàng
- [x] Đánh giá sản phẩm
- [x] Theo dõi đơn hàng
- [x] Wishlist
- [x] CMS Pages

### ✅ Admin Dashboard
- [x] Login với role check (ADMIN only)
- [x] Dashboard layout with sidebar
- [x] Quản lý sản phẩm (list)
- [ ] Thêm/sửa/xóa sản phẩm
- [ ] Quản lý đơn hàng
- [ ] Quản lý người dùng
- [ ] Dashboard thống kê
- [ ] Quản lý CMS pages
- [ ] Settings

### ✅ Backend API
- [x] Authentication (JWT)
- [x] Products CRUD với filters
- [x] Orders management
- [x] Cart operations
- [x] Reviews management
- [x] File upload (images to S3)
- [x] User management
- [x] Categories & Collections
- [x] Wishlist
- [x] Addresses
- [x] CMS Pages
- [x] Settings
- [x] Auto clear cart after checkout

---

## Next Steps

### Frontend
1. Optimize ISR strategies
2. Add more filters & sorting
3. Implement search functionality
4. Add product recommendations
5. Improve checkout UX

### Admin
1. Complete product CRUD
2. Order management interface
3. User management interface
4. Dashboard analytics
5. Bulk operations
6. Export/Import data

### Backend
1. Add Redis caching
2. Implement search with Elasticsearch
3. Add email notifications
4. Payment gateway integration
5. Inventory management
6. Analytics endpoints

---

## Migration Notes

### Moved from frontend/app/admin to admin/src
- All admin pages
- Admin components
- Admin-specific state management
- Admin authentication flow

### Kept in frontend/
- Shop pages
- Product pages
- Checkout flow
- User account
- Public pages
- Customer-facing features

---

## Kết luận

Kiến trúc tách biệt giữa Client (Next.js) và Admin (React SPA) mang lại:

- 🚀 **Performance tối ưu** cho cả client và admin
- 👨‍💻 **Developer experience tuyệt vời** với HMR nhanh
- 🔒 **Security cao** với admin tách biệt
- 📈 **Scalability dễ dàng** với deploy độc lập
- 🛠️ **Maintainability tốt** với code rõ ràng

---

**Tác giả**: LUMI Development Team  
**Cập nhật**: 22/01/2026
