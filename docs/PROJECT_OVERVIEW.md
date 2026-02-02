# LUMI E-commerce Platform

> **Nền tảng thương mại điện tử với kiến trúc tách biệt Frontend/Admin**

## 🏗️ Kiến trúc hệ thống

```
LUMIweb/
├── backend/          # Node.js + Express + Prisma (Port 5002)
├── admin/            # React SPA - Admin Panel (Port 3001)
└── frontend/         # Next.js - Client Website (Port 3000)
```

### Backend (Node.js + Express)
- **Framework**: Express.js
- **ORM**: Prisma
- **Database**: PostgreSQL/MySQL
- **Port**: 5002
- **API**: RESTful API với 91+ endpoints
- **Docs**: `/backend/ADMIN_API.md`

### Admin (React SPA)
- **Framework**: React 18 + Vite 5
- **Router**: React Router v6
- **State**: Redux Toolkit + Redux Persist
- **UI**: Shadcn UI + Tailwind CSS
- **Port**: 3001
- **Docs**: `/admin/ADMIN_IMPLEMENTATION_COMPLETE.md`

### Frontend (Next.js)
- **Framework**: Next.js 14
- **State**: Redux Toolkit
- **UI**: Shadcn UI + Tailwind CSS
- **Port**: 3000
- **Features**: SSR, SEO optimization

## 🚀 Quick Start

### 1. Backend Setup
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```
Backend chạy tại: http://localhost:5002

### 2. Admin Setup
```bash
cd admin
npm install
npm run dev
```
Admin chạy tại: http://localhost:3001

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend chạy tại: http://localhost:3000

## 📦 Module Admin - Tính năng

### ✅ Đã triển khai đầy đủ

| Module | Tính năng | Status |
|--------|-----------|--------|
| **Authentication** | Login, Logout, Token persist | ✅ 100% |
| **Dashboard** | Tổng quan hệ thống | ✅ 100% |
| **Products** | CRUD, Variants, Images, Stock | ✅ 100% |
| **Categories** | CRUD, Tree view, Reorder | ✅ 100% |
| **Collections** | CRUD, Add/Remove products | ✅ 100% |
| **Orders** | List, Detail, Update status | ✅ 85% |
| **Users** | List, Role management | ⚠️ 60% |
| **Reviews** | Moderation, Approve/Reject | ✅ 100% |
| **CMS Pages** | CRUD, Publish, SEO | ✅ 100% |
| **Settings** | System config, Inline edit | ✅ 100% |

### 🎯 Các tính năng nổi bật

#### Categories Management
- 🌲 Hierarchical tree view
- 🔄 Drag-drop reordering
- 🛡️ Safe delete với moveProductsTo
- 👁️ Visibility badges

#### Collections Management
- 📦 Visual product picker
- ➕ Add/Remove products
- ⭐ Featured collections
- 🔍 Product search

#### Reviews Moderation
- ✅ Approve/Reject workflow
- 💬 Admin responses
- 🌟 Star rating display
- 🔐 Verified purchase badge

#### Settings Management
- ⚙️ System-wide config
- 📝 Inline editing
- 🏷️ Type-aware (string/number/boolean/json)
- ⚡ Bulk update support

## 📚 Documentation

### Backend
- [`ADMIN_API.md`](backend/ADMIN_API.md) - Complete API reference (60+ endpoints)
- [`API_ENDPOINTS.md`](API_ENDPOINTS.md) - API overview
- [`ARCHITECTURE.md`](ARCHITECTURE.md) - System architecture

### Admin
- [`ADMIN_IMPLEMENTATION_COMPLETE.md`](admin/ADMIN_IMPLEMENTATION_COMPLETE.md) - Chi tiết triển khai admin
- [`ADMIN_README.md`](admin/ADMIN_README.md) - Admin module guide

### Frontend
- [`FRONTEND_IMPLEMENTATION_COMPLETE.md`](frontend/FRONTEND_IMPLEMENTATION_COMPLETE.md) - Frontend details
- [`CHECKOUT_UX_IMPROVEMENT.md`](frontend/CHECKOUT_UX_IMPROVEMENT.md) - Checkout flow

## 🔐 Authentication Flow

### Admin Login
1. User nhập email/password tại `/login`
2. Backend validate → trả về JWT token
3. Redux lưu `{ user, token }` vào state
4. Redux Persist sync xuống localStorage
5. Axios interceptor inject token vào mọi request
6. Token expire → auto logout → redirect login

### API Request
```typescript
// Auto inject token
Authorization: Bearer <token>

// API client tự động xử lý
const data = await productsAPI.getAll();
```

## 📊 Database Schema

### Core Models
- **User** - Tài khoản (ADMIN, CUSTOMER)
- **Product** - Sản phẩm
- **ProductVariant** - Biến thể sản phẩm
- **Category** - Danh mục (hierarchical)
- **Collection** - Bộ sưu tập
- **Order** - Đơn hàng
- **OrderItem** - Chi tiết đơn hàng
- **Review** - Đánh giá sản phẩm
- **Page** - Trang CMS
- **Setting** - Cài đặt hệ thống

Schema chi tiết: [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma)

## 🛠️ Tech Stack

### Backend
- Node.js 18+
- Express.js
- Prisma ORM
- PostgreSQL/MySQL
- JWT Authentication
- Multer (File upload)
- bcrypt (Password hashing)

### Admin Panel
- React 18
- TypeScript
- Vite 5
- React Router v6
- Redux Toolkit
- Redux Persist
- Axios
- Shadcn UI
- Tailwind CSS
- Lucide Icons
- Sonner (Toast)

### Frontend
- Next.js 14
- TypeScript
- Redux Toolkit
- Shadcn UI
- Tailwind CSS

## 📝 API Endpoints Overview

### Products (8 endpoints)
```
GET    /api/admin/products
GET    /api/admin/products/:id
POST   /api/admin/products
PUT    /api/admin/products/:id
DELETE /api/admin/products/:id
PUT    /api/admin/products/:id/stock
```

### Categories (7 endpoints)
```
GET    /api/admin/categories
GET    /api/admin/categories/:id
POST   /api/admin/categories
PUT    /api/admin/categories/:id
DELETE /api/admin/categories/:id
PUT    /api/admin/categories/reorder
```

### Collections (7 endpoints)
```
GET    /api/admin/collections
GET    /api/admin/collections/:id
POST   /api/admin/collections
PUT    /api/admin/collections/:id
DELETE /api/admin/collections/:id
POST   /api/admin/collections/:id/products
DELETE /api/admin/collections/:id/products
```

### Orders (6 endpoints)
```
GET    /api/admin/orders
GET    /api/admin/orders/:id
PUT    /api/admin/orders/:id/status
PUT    /api/admin/orders/:id/payment-status
```

### Reviews (3 endpoints)
```
GET    /api/admin/reviews
PUT    /api/admin/reviews/:id/status
PUT    /api/admin/reviews/:id/respond
```

### Pages/CMS (7 endpoints)
```
GET    /api/pages
GET    /api/pages/:id
GET    /api/pages/slug/:slug
POST   /api/admin/pages
PUT    /api/admin/pages/:id
DELETE /api/admin/pages/:id
PUT    /api/admin/pages/:id/publish
```

### Settings (6 endpoints)
```
GET    /api/admin/settings
GET    /api/admin/settings/:key
POST   /api/admin/settings
PUT    /api/admin/settings/:key
PUT    /api/admin/settings/bulk
DELETE /api/admin/settings/:key
```

### Users (6 endpoints)
```
GET    /api/admin/users
GET    /api/admin/users/:id
PUT    /api/admin/users/:id
PUT    /api/admin/users/:id/role
DELETE /api/admin/users/:id
```

Full API documentation: [`backend/ADMIN_API.md`](backend/ADMIN_API.md)

## 🔄 Development Workflow

### 1. Backend Development
```bash
cd backend
npm run dev          # Start dev server
npx prisma studio    # Open Prisma Studio (DB GUI)
npx prisma migrate dev --name <name>  # Create migration
```

### 2. Admin Development
```bash
cd admin
npm run dev          # Start Vite dev server
npm run build        # Production build
npm run preview      # Preview production build
```

### 3. Frontend Development
```bash
cd frontend
npm run dev          # Start Next.js dev server
npm run build        # Production build
npm start            # Start production server
```

## 🐛 Troubleshooting

### "No token found" - 401 Unauthorized
**Nguyên nhân**: Token không được lưu đúng cách
**Giải pháp**:
1. Kiểm tra Redux state: `state.auth.token`
2. Xóa localStorage: `localStorage.clear()`
3. Login lại

### Redux Persist State Migration
**Nguyên nhân**: State structure thay đổi
**Giải pháp**: Migration tự động chạy trong `store.ts`

### CORS Errors
**Nguyên nhân**: Backend chưa config CORS
**Giải pháp**: Thêm trong `backend/src/server.js`:
```javascript
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
```

## 📈 Performance

### Admin Panel
- ⚡ Vite build - Fast refresh < 50ms
- 🗄️ Redux Persist - Instant app restore
- 📦 Code splitting với React.lazy()
- 🎨 Tailwind CSS - Optimized bundle

### Frontend
- 🚀 Next.js SSR - SEO optimized
- 📦 Image optimization
- 🎯 Route prefetching
- 💨 Fast page transitions

## 🔒 Security

### Backend
- ✅ JWT với expiry time
- ✅ bcrypt password hashing
- ✅ Role-based access control (ADMIN/CUSTOMER)
- ✅ Input validation
- ✅ SQL injection protection (Prisma)

### Admin
- ✅ Token auto-refresh
- ✅ Auto logout khi 401
- ✅ XSS protection
- ✅ HTTPS required (production)

## 📦 Deployment

### Backend
```bash
cd backend
npm run build         # If using TypeScript
npm start             # Start production server
```

### Admin
```bash
cd admin
npm run build         # Build static files
# Deploy dist/ folder lên hosting (Vercel, Netlify)
```

### Frontend
```bash
cd frontend
npm run build
npm start             # Start Next.js production
```

## 🎨 UI/UX

### Admin Design System
- **Colors**: Gray 900 sidebar, Blue 600 active, Yellow 500 featured
- **Icons**: Lucide React
- **Components**: Shadcn UI (button, input, card, table, badge, dialog)
- **Notifications**: Sonner toast (top-right)
- **Layout**: Fixed sidebar (256px) + main content

### Responsive
- ✅ Desktop optimized (1920x1080)
- ⚠️ Tablet/Mobile cần cải thiện

## 🤝 Contributing

### Code Style
- TypeScript strict mode
- ESLint + Prettier
- Component naming: PascalCase
- File naming: kebab-case or PascalCase (components)

### Git Workflow
```bash
git checkout -b feature/your-feature
git commit -m "feat: add feature"
git push origin feature/your-feature
```

## 📞 Support

Liên hệ team dev để được hỗ trợ:
- Backend issues → Check `/backend/ADMIN_API.md`
- Admin issues → Check `/admin/ADMIN_IMPLEMENTATION_COMPLETE.md`
- Frontend issues → Check `/frontend/FRONTEND_IMPLEMENTATION_COMPLETE.md`

## 📄 License

Private project - All rights reserved

---

**Built with ❤️ by LUMI Team**

Last updated: 2024
Version: 1.0.0
