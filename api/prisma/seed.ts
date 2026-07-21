import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import "dotenv/config";

// Cấu hình giống PrismaService để đảm bảo kết nối thành công
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@lumiweb.vn';
  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    console.error('❌ LỖI: ADMIN_PASSWORD không được để trống trong .env');
    process.exit(1);
  }

  console.log('🌱 Đang khởi tạo dữ liệu mẫu...');

  // 1. Tạo tài khoản Admin (Sử dụng upsert để tránh trùng lặp)
  const hashedPassword = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
    },
    create: {
      email,
      name: 'LUMI Administrator',
      password: hashedPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerified: new Date(),
    },
  });

  console.log(`✅ Đã sẵn sàng tài khoản Admin: ${admin.email}`);
  console.log('✅ Hoàn tất quá trình Seed dữ liệu.');
}

main()
  .catch((e) => {
    console.error('❌ Quá trình Seed thất bại:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end(); // Đóng pool kết nối
  });
