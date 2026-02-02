import { PrismaClient } from '@prisma/client';

/**
 * Seed Products
 */
export async function seedProducts(prisma, categories, collections) {
  console.log('📦 Seeding products...');

  // Product 1: Wireless Headphones
  const product1 = await prisma.product.upsert({
    where: { handle: 'premium-wireless-headphones' },
    update: {},
    create: {
      title: 'Premium Wireless Headphones',
      handle: 'premium-wireless-headphones',
      description: 'High-quality wireless headphones with noise cancellation',
      descriptionHtml: '<p>High-quality wireless headphones with <strong>noise cancellation</strong></p>',
      productType: 'Audio',
      vendor: 'TechBrand',
      tags: ['audio', 'wireless', 'premium'],
      status: 'ACTIVE',
      availableForSale: true,
      isFeatured: true,
      categoryId: categories.electronics.id,
      seoTitle: 'Premium Wireless Headphones - TechBrand',
      seoDescription: 'Experience premium sound quality',
      currencyCode: 'VND',
      publishedAt: new Date(),
      
      options: {
        create: [
          {
            name: 'Color',
            position: 1,
            values: {
              create: [
                { name: 'Black', position: 1 },
                { name: 'White', position: 2 },
                { name: 'Red', position: 3 },
              ],
            },
          },
        ],
      },
      
      variants: {
        create: [
          {
            title: 'Black',
            sku: 'WH-BLK-001',
            price: 2990000,
            compareAtPrice: 3490000,
            availableForSale: true,
            inventoryQuantity: 100,
            selectedOptions: [{ name: 'Color', value: 'Black' }],
            position: 1,
          },
          {
            title: 'White',
            sku: 'WH-WHT-001',
            price: 2990000,
            compareAtPrice: 3490000,
            availableForSale: true,
            inventoryQuantity: 75,
            selectedOptions: [{ name: 'Color', value: 'White' }],
            position: 2,
          },
          {
            title: 'Red',
            sku: 'WH-RED-001',
            price: 2990000,
            compareAtPrice: 3490000,
            availableForSale: true,
            inventoryQuantity: 50,
            selectedOptions: [{ name: 'Color', value: 'Red' }],
            position: 3,
          },
        ],
      },
      
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
            altText: 'Premium Wireless Headphones',
            width: 800,
            height: 800,
            position: 1,
          },
        ],
      },
    },
  });

  // Product 2: Cotton T-Shirt
  const product2 = await prisma.product.upsert({
    where: { handle: 'classic-cotton-t-shirt' },
    update: {},
    create: {
      title: 'Classic Cotton T-Shirt',
      handle: 'classic-cotton-t-shirt',
      description: 'Comfortable cotton t-shirt for everyday wear',
      descriptionHtml: '<p>Comfortable <strong>100% cotton</strong> t-shirt</p>',
      productType: 'Apparel',
      vendor: 'BasicWear',
      tags: ['clothing', 'casual', 'cotton'],
      status: 'ACTIVE',
      availableForSale: true,
      categoryId: categories.clothing.id,
      currencyCode: 'VND',
      publishedAt: new Date(),
      
      options: {
        create: [
          {
            name: 'Size',
            position: 1,
            values: {
              create: [
                { name: 'S', position: 1 },
                { name: 'M', position: 2 },
                { name: 'L', position: 3 },
                { name: 'XL', position: 4 },
              ],
            },
          },
          {
            name: 'Color',
            position: 2,
            values: {
              create: [
                { name: 'Black', position: 1 },
                { name: 'White', position: 2 },
                { name: 'Navy', position: 3 },
              ],
            },
          },
        ],
      },
      
      variants: {
        create: [
          {
            title: 'Black / M',
            sku: 'TSHIRT-BLK-M',
            price: 299000,
            availableForSale: true,
            inventoryQuantity: 200,
            selectedOptions: [
              { name: 'Size', value: 'M' },
              { name: 'Color', value: 'Black' },
            ],
            position: 1,
          },
          {
            title: 'White / M',
            sku: 'TSHIRT-WHT-M',
            price: 299000,
            availableForSale: true,
            inventoryQuantity: 150,
            selectedOptions: [
              { name: 'Size', value: 'M' },
              { name: 'Color', value: 'White' },
            ],
            position: 2,
          },
          {
            title: 'Navy / L',
            sku: 'TSHIRT-NVY-L',
            price: 299000,
            availableForSale: true,
            inventoryQuantity: 120,
            selectedOptions: [
              { name: 'Size', value: 'L' },
              { name: 'Color', value: 'Navy' },
            ],
            position: 3,
          },
        ],
      },
      
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab',
            altText: 'Classic Cotton T-Shirt',
            width: 800,
            height: 800,
            position: 1,
          },
        ],
      },
    },
  });

  // Add products to featured collection
  const existingProduct1 = await prisma.collectionProduct.findFirst({
    where: {
      collectionId: collections.featured.id,
      productId: product1.id,
    },
  });

  if (!existingProduct1) {
    await prisma.collectionProduct.create({
      data: {
        collectionId: collections.featured.id,
        productId: product1.id,
        position: 1,
      },
    });
  }

  const existingProduct2 = await prisma.collectionProduct.findFirst({
    where: {
      collectionId: collections.featured.id,
      productId: product2.id,
    },
  });

  if (!existingProduct2) {
    await prisma.collectionProduct.create({
      data: {
        collectionId: collections.featured.id,
        productId: product2.id,
        position: 2,
      },
    });
  }

  console.log('✅ Created products:', product1.title, product2.title);
  
  return { product1, product2 };
}
