import { PrismaClient } from '@prisma/client';

// Tạo instance Prisma Client
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['error', 'warn']  // Removed 'query' to reduce verbose logging
    : ['error'],
});

// Kết nối tới database
export const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log('✅ Kết nối Prisma đến PostgreSQL thành công!');
  } catch (error) {
    console.error('❌ Kết nối Prisma thất bại:', error);
    process.exit(1);
  }
};

// Disconnect khi app shutdown
export const disconnectDB = async () => {
  await prisma.$disconnect();
  console.log('Đã ngắt kết nối Prisma');
};

export default prisma;
