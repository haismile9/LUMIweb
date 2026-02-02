# LUMI Web Backend - Setup Guide

Hướng dẫn chi tiết cài đặt và chạy backend API cho LUMI Web E-commerce.

## 📋 Yêu Cầu Hệ Thống

### Phần Mềm Cần Thiết

- **Node.js**: v18.0.0 trở lên
- **npm**: v9.0.0 trở lên (hoặc yarn v1.22.0+)
- **PostgreSQL**: v14.0 trở lên
- **Git**: v2.30.0 trở lên

### Kiểm Tra Phiên Bản

```bash
node --version    # v18.0.0+
npm --version     # v9.0.0+
psql --version    # PostgreSQL 14+
git --version     # v2.30.0+
```

## 🔧 Cài Đặt PostgreSQL

### Windows

1. Tải PostgreSQL từ: https://www.postgresql.org/download/windows/
2. Chạy installer và làm theo hướng dẫn
3. Ghi nhớ password của user `postgres`
4. Kiểm tra cài đặt:
   ```powershell
   psql -U postgres
   ```

### macOS

```bash
# Sử dụng Homebrew
brew install postgresql@14
brew services start postgresql@14

# Kiểm tra
psql postgres
```

### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Kiểm tra
sudo -u postgres psql
```

## 🗄️ Tạo Database

### Cách 1: Sử dụng psql

```bash
# Kết nối đến PostgreSQL
psql -U postgres

# Tạo database
CREATE DATABASE lumiweb_db;

# Tạo user (optional)
CREATE USER lumiweb_user WITH PASSWORD 'your_secure_password';

# Grant quyền
GRANT ALL PRIVILEGES ON DATABASE lumiweb_db TO lumiweb_user;

# Thoát
\q
```

### Cách 2: Sử dụng pgAdmin

1. Mở pgAdmin
2. Right-click "Databases" → "Create" → "Database"
3. Nhập tên: `lumiweb_db`
4. Click "Save"

## 📦 Cài Đặt Project

### 1. Clone Repository

```bash
# Clone project
git clone <repository-url>
cd LUMIweb/backend
```

### 2. Cài Đặt Dependencies

```bash
# Sử dụng npm
npm install

# Hoặc sử dụng yarn
yarn install
```

### 3. Cấu Hình Environment Variables

```bash
# Copy file .env.example
cp .env.example .env

# Chỉnh sửa file .env
notepad .env     # Windows
nano .env        # Linux/macOS
code .env        # VS Code
```

### 4. Cấu Hình File .env

Mở file `.env` và điền thông tin:

```env
# Server Configuration
NODE_ENV=development
PORT=5001

# Database Configuration
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/lumiweb_db"

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Upload Configuration (Future)
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880

# Email Configuration (Future)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Payment Gateway (Future)
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
```

### ⚠️ Lưu Ý Quan Trọng

- **JWT_SECRET**: Đổi thành chuỗi ngẫu nhiên phức tạp
- **DATABASE_URL**: Thay thế `your_password` bằng password PostgreSQL của bạn
- **CORS_ORIGIN**: URL của frontend (Next.js app)

### Generate JWT Secret (Optional)

```bash
# Linux/macOS
openssl rand -base64 64

# Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"

# PowerShell
[Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

## 🗃️ Database Migration & Seeding

### 1. Chạy Migrations

```bash
# Generate Prisma Client
npx prisma generate

# Chạy migrations
npx prisma migrate dev --name init

# Hoặc reset database (xóa hết data)
npx prisma migrate reset
```

### 2. Seed Database (Optional)

```bash
# Chạy seeder để tạo dữ liệu mẫu
npm run seed

# Hoặc
npx prisma db seed
```

### 3. Mở Prisma Studio (Database GUI)

```bash
npx prisma studio
# Mở browser tại http://localhost:5555
```

## 🚀 Chạy Server

### Development Mode (với hot reload)

```bash
npm run dev
```

Server sẽ chạy tại: `http://localhost:5001`

### Production Mode

```bash
npm start
```

### Kiểm Tra Health

```bash
# Sử dụng curl
curl http://localhost:5001/health

# Hoặc mở browser
http://localhost:5001/health
```

**Expected Response:**
```json
{
  "status": "OK",
  "message": "Server đang chạy"
}
```

## 🧪 Test API với cURL

### 1. Register User

```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Save the token from response!**

### 3. Get Current User

```bash
curl http://localhost:5001/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 4. Get All Users (Admin)

```bash
curl http://localhost:5001/api/users?page=1&limit=10 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## 🛠️ Useful Commands

### Package.json Scripts

```bash
npm run dev          # Start development server
npm start            # Start production server
npm run migrate      # Run database migrations
npm run seed         # Seed database
npm run studio       # Open Prisma Studio
npm run generate     # Generate Prisma Client
```

### Prisma Commands

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Reset database
npx prisma migrate reset

# Deploy migrations (production)
npx prisma migrate deploy

# Open Prisma Studio
npx prisma studio

# Format schema
npx prisma format

# Validate schema
npx prisma validate

# Pull database schema
npx prisma db pull

# Push schema changes (dev only)
npx prisma db push
```

## 🐛 Troubleshooting

### 1. Port Already in Use

```bash
# Windows - Kill process on port 5001
netstat -ano | findstr :5001
taskkill /PID <PID> /F

# Linux/macOS
lsof -ti:5001 | xargs kill -9

# Hoặc đổi PORT trong .env
PORT=5002
```

### 2. Database Connection Error

```
Error: Can't reach database server at localhost:5432
```

**Solutions:**
- Kiểm tra PostgreSQL đang chạy:
  ```bash
  # Windows
  net start postgresql-x64-14
  
  # Linux
  sudo systemctl status postgresql
  
  # macOS
  brew services list
  ```
- Kiểm tra DATABASE_URL trong `.env`
- Kiểm tra firewall/antivirus

### 3. Prisma Migration Error

```bash
# Reset và migrate lại
npx prisma migrate reset
npx prisma migrate dev --name init
```

### 4. Module Not Found Error

```bash
# Cài lại dependencies
rm -rf node_modules package-lock.json
npm install

# Regenerate Prisma Client
npx prisma generate
```

### 5. JWT Token Invalid

- Kiểm tra `JWT_SECRET` trong `.env`
- Đảm bảo server đã restart sau khi đổi `.env`
- Token có thể đã hết hạn (login lại)

### 6. CORS Error from Frontend

```env
# Trong .env, thêm origin của frontend
CORS_ORIGIN=http://localhost:3000
```

Hoặc trong `server.js`:
```javascript
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
}));
```

## 📚 Recommended Tools

### API Testing
- **Postman**: https://www.postman.com/downloads/
- **Insomnia**: https://insomnia.rest/download
- **Thunder Client** (VS Code Extension)

### Database Management
- **pgAdmin**: https://www.pgadmin.org/download/
- **DBeaver**: https://dbeaver.io/download/
- **Prisma Studio**: `npx prisma studio`

### VS Code Extensions
- **Prisma**: Syntax highlighting cho schema
- **Thunder Client**: API testing trong VS Code
- **PostgreSQL**: Database management
- **ESLint**: Code linting
- **Prettier**: Code formatting

## 🔐 Security Checklist

### Development
- ✅ Sử dụng `.env` cho secrets
- ✅ Add `.env` vào `.gitignore`
- ✅ Sử dụng bcrypt cho password hashing
- ✅ Implement JWT authentication
- ✅ Validate user input

### Production
- ⚠️ Set `NODE_ENV=production`
- ⚠️ Use strong `JWT_SECRET`
- ⚠️ Enable HTTPS
- ⚠️ Set up rate limiting
- ⚠️ Configure CORS properly
- ⚠️ Use environment-specific DATABASE_URL
- ⚠️ Enable database SSL connection
- ⚠️ Set up monitoring & logging

## 📊 Project Structure After Setup

```
backend/
├── node_modules/          # Dependencies (git ignored)
├── prisma/
│   ├── migrations/        # Database migrations
│   └── schema.prisma      # Database schema
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── routes/
│   └── server.js
├── .env                   # Your config (git ignored)
├── .env.example           # Template
├── package.json
└── README.md
```

## 🎯 Next Steps

1. ✅ Setup complete
2. ✅ Test API endpoints
3. 📝 Implement remaining modules (Products, Orders, etc.)
4. 🧪 Write tests
5. 📚 Document APIs
6. 🚀 Deploy to production

## 🆘 Need Help?

- Check [README.md](README.md) for API documentation
- Review [SYSTEM.md](SYSTEM.md) for architecture details
- Check issues on GitHub
- Contact development team

## 📝 Environment Variables Reference

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Environment | `development` | ✅ |
| `PORT` | Server port | `5001` | ✅ |
| `DATABASE_URL` | PostgreSQL connection | `postgresql://...` | ✅ |
| `JWT_SECRET` | JWT signing key | `random_secret_key` | ✅ |
| `JWT_EXPIRES_IN` | Token expiration | `7d` | ✅ |
| `CORS_ORIGIN` | Allowed origins | `http://localhost:3000` | ✅ |

---

**Happy Coding! 🚀**
