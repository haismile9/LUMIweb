import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/**
 * Seed Users
 */
export async function seedUsers(prisma) {
  console.log('👤 Seeding users...');

  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@lumi.com' },
    update: {},
    create: {
      email: 'admin@lumi.com',
      name: 'Admin User',
      password: hashedPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerified: new Date(),
    },
  });

  // Create test customer
  const customerPassword = await bcrypt.hash('customer123', 10);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      name: 'Test Customer',
      password: customerPassword,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      emailVerified: new Date(),
    },
  });

  console.log('✅ Created users:', admin.email, customer.email);
  
  return { admin, customer };
}
