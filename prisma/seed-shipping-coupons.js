// prisma/seed-shipping-coupons.js
// Script seed riêng cho Shipping Methods và Coupons

import { PrismaClient } from '@prisma/client';
import { shippingMethods } from './seeders/shipping.js';
import { coupons } from './seeders/coupons.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Shipping Methods và Coupons...');

  // Seed Shipping Methods
  let shippingCount = 0;
  for (const method of shippingMethods) {
    try {
      // Map data theo schema
      const data = {
        name: method.name,
        code: method.code,
        price: method.price,
        freeShippingThreshold: method.freeShippingThreshold || null,
        estimatedDays: method.estimatedDays || null,
        estimatedDaysMax: method.estimatedDaysMax || null,
        availableProvinces: method.availableProvinces || [],
        isActive: method.isActive ?? true,
        position: method.position || 0,
        description: method.description || null,
      };

      await prisma.shippingMethod.upsert({
        where: { code: method.code },
        update: data,
        create: data,
      });
      shippingCount++;
      console.log(`  ✓ ${method.name}`);
    } catch (error) {
      console.log(`  ⚠️ ${method.code}: ${error.message}`);
    }
  }
  console.log(`✅ Seeded ${shippingCount} shipping methods`);

  // Seed Coupons
  let couponCount = 0;
  for (const coupon of coupons) {
    try {
      await prisma.coupon.upsert({
        where: { code: coupon.code },
        update: coupon,
        create: coupon,
      });
      couponCount++;
      console.log(`  ✓ ${coupon.code}`);
    } catch (error) {
      console.log(`  ⚠️ ${coupon.code}: ${error.message}`);
    }
  }
  console.log(`✅ Seeded ${couponCount} coupons`);

  console.log('🎉 Done!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
