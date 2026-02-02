import { PrismaClient } from '@prisma/client';

/**
 * Seed Categories
 */
export async function seedCategories(prisma) {
  console.log('📁 Seeding categories...');

  const electronics = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {},
    create: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Electronic devices and gadgets',
      isVisible: true,
      position: 1,
    },
  });

  const smartphones = await prisma.category.upsert({
    where: { slug: 'smartphones' },
    update: {},
    create: {
      name: 'Smartphones',
      slug: 'smartphones',
      description: 'Latest smartphones',
      isVisible: true,
      position: 1,
      parentId: electronics.id,
      level: 1,
    },
  });

  const clothing = await prisma.category.upsert({
    where: { slug: 'clothing' },
    update: {},
    create: {
      name: 'Clothing',
      slug: 'clothing',
      description: 'Fashion and apparel',
      isVisible: true,
      position: 2,
    },
  });

  const accessories = await prisma.category.upsert({
    where: { slug: 'accessories' },
    update: {},
    create: {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Fashion accessories',
      isVisible: true,
      position: 3,
    },
  });

  console.log('✅ Created categories:', electronics.name, smartphones.name, clothing.name, accessories.name);
  
  return { electronics, smartphones, clothing, accessories };
}
