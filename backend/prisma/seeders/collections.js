import { PrismaClient } from '@prisma/client';

/**
 * Seed Collections
 */
export async function seedCollections(prisma) {
  console.log('🗂️  Seeding collections...');

  const featured = await prisma.collection.upsert({
    where: { handle: 'featured' },
    update: {},
    create: {
      title: 'Featured Products',
      handle: 'featured',
      description: 'Our featured products',
      isVisible: true,
      isFeatured: true,
      position: 1,
    },
  });

  const newArrivals = await prisma.collection.upsert({
    where: { handle: 'new-arrivals' },
    update: {},
    create: {
      title: 'New Arrivals',
      handle: 'new-arrivals',
      description: 'Latest products in our store',
      isVisible: true,
      isFeatured: false,
      position: 2,
    },
  });

  const sale = await prisma.collection.upsert({
    where: { handle: 'sale' },
    update: {},
    create: {
      title: 'Sale',
      handle: 'sale',
      description: 'Products on sale',
      isVisible: true,
      isFeatured: true,
      position: 3,
    },
  });

  console.log('✅ Created collections:', featured.title, newArrivals.title, sale.title);
  
  return { featured, newArrivals, sale };
}
