import { PrismaClient } from '@prisma/client';
import { seedUsers } from './seeders/users.js';
import { seedCategories } from './seeders/categories.js';
import { seedCollections } from './seeders/collections.js';
import { seedProducts } from './seeders/products.js';
import { seedPages } from './seeders/pages.js';
import { seedSettings } from './seeders/settings.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...\n');

  try {
    // 1. Seed Users
    const users = await seedUsers(prisma);

    // 2. Seed Categories
    const categories = await seedCategories(prisma);

    // 3. Seed Collections
    const collections = await seedCollections(prisma);

    // 4. Seed Products (depends on categories and collections)
    const products = await seedProducts(prisma, categories, collections);

    // 5. Seed Pages
    const pages = await seedPages(prisma);

    // 6. Seed Settings
    await seedSettings(prisma);

    console.log('\n🎉 Database seed completed successfully!');
    console.log('\n📝 Admin Login Credentials:');
    console.log('   Email:    admin@lumi.com');
    console.log('   Password: admin123');
    console.log('\n👤 Test Customer Credentials:');
    console.log('   Email:    customer@example.com');
    console.log('   Password: customer123');
  } catch (error) {
    console.error('\n❌ Seed failed:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('❌ Fatal error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log('\n👋 Database connection closed');
  });
