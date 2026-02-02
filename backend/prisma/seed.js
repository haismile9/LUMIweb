import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // 1. Create Admin User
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
  console.log('✅ Created admin user:', admin.email);

  // 2. Create Categories
  const electronics = await prisma.category.create({
    data: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Electronic devices and gadgets',
      isVisible: true,
      position: 1,
    },
  });

  const smartphones = await prisma.category.create({
    data: {
      name: 'Smartphones',
      slug: 'smartphones',
      description: 'Latest smartphones',
      isVisible: true,
      position: 1,
      parentId: electronics.id,
      level: 1,
    },
  });

  const clothing = await prisma.category.create({
    data: {
      name: 'Clothing',
      slug: 'clothing',
      description: 'Fashion and apparel',
      isVisible: true,
      position: 2,
    },
  });

  console.log('✅ Created categories');

  // 3. Create Collection
  const featured = await prisma.collection.create({
    data: {
      title: 'Featured Products',
      handle: 'featured',
      description: 'Our featured products',
      isVisible: true,
      isFeatured: true,
      position: 1,
    },
  });

  console.log('✅ Created collection');

  // 4. Create Product with Variants
  const product1 = await prisma.product.create({
    data: {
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
      categoryId: electronics.id,
      seoTitle: 'Premium Wireless Headphones - TechBrand',
      seoDescription: 'Experience premium sound quality',
      currencyCode: 'VND',
      publishedAt: new Date(),
      
      // Create options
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
      
      // Create variants
      variants: {
        create: [
          {
            title: 'Black',
            sku: 'WH-BLK-001',
            price: 299.99,
            compareAtPrice: 349.99,
            availableForSale: true,
            inventoryQuantity: 100,
            selectedOptions: [{ name: 'Color', value: 'Black' }],
            position: 1,
          },
          {
            title: 'White',
            sku: 'WH-WHT-001',
            price: 299.99,
            compareAtPrice: 349.99,
            availableForSale: true,
            inventoryQuantity: 75,
            selectedOptions: [{ name: 'Color', value: 'White' }],
            position: 2,
          },
          {
            title: 'Red',
            sku: 'WH-RED-001',
            price: 299.99,
            compareAtPrice: 349.99,
            availableForSale: true,
            inventoryQuantity: 50,
            selectedOptions: [{ name: 'Color', value: 'Red' }],
            position: 3,
          },
        ],
      },
      
      // Create images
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

  // Add product to collection
  await prisma.collectionProduct.create({
    data: {
      collectionId: featured.id,
      productId: product1.id,
      position: 1,
    },
  });

  console.log('✅ Created product with variants');

  // 5. Create T-shirt with Size & Color options
  const product2 = await prisma.product.create({
    data: {
      title: 'Classic Cotton T-Shirt',
      handle: 'classic-cotton-t-shirt',
      description: 'Comfortable cotton t-shirt for everyday wear',
      descriptionHtml: '<p>Comfortable <strong>100% cotton</strong> t-shirt</p>',
      productType: 'Apparel',
      vendor: 'BasicWear',
      tags: ['clothing', 'casual', 'cotton'],
      status: 'ACTIVE',
      availableForSale: true,
      categoryId: clothing.id,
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
            price: 29.99,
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
            price: 29.99,
            availableForSale: true,
            inventoryQuantity: 150,
            selectedOptions: [
              { name: 'Size', value: 'M' },
              { name: 'Color', value: 'White' },
            ],
            position: 2,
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

  console.log('✅ Created t-shirt product');

  // 6. Create Pages
  await prisma.page.create({
    data: {
      title: 'About Us',
      handle: 'about',
      body: 'Welcome to LUMI Store. We are committed to providing quality products.',
      bodySummary: 'Learn more about LUMI Store',
      status: 'PUBLISHED',
      seoTitle: 'About Us - LUMI Store',
      seoDescription: 'Learn more about our story',
    },
  });

  await prisma.page.create({
    data: {
      title: 'Terms of Service',
      handle: 'terms',
      body: 'Terms and conditions for using our store.',
      bodySummary: 'Read our terms',
      status: 'PUBLISHED',
    },
  });

  console.log('✅ Created pages');

  // 7. Create Settings
  await prisma.setting.createMany({
    data: [
      {
        key: 'store_name',
        value: 'LUMI Store',
        type: 'string',
        description: 'Store name',
      },
      {
        key: 'store_currency',
        value: 'VND',
        type: 'string',
        description: 'Default currency',
      },
      {
        key: 'tax_rate',
        value: '0.1',
        type: 'number',
        description: 'Tax rate (10%)',
      },
      {
        key: 'free_shipping_threshold',
        value: '100',
        type: 'number',
        description: 'Free shipping over $100',
      },
    ],
  });

  console.log('✅ Created settings');

  // 8. Create Shipping Methods
  await prisma.shippingMethod.createMany({
    data: [
      {
        name: 'Giao hàng tiêu chuẩn',
        code: 'STANDARD',
        description: 'Giao hàng trong 3-5 ngày làm việc',
        price: 30000,
        estimatedDays: '3-5 ngày',
        sortOrder: 1,
        isActive: true,
      },
      {
        name: 'Giao hàng nhanh',
        code: 'EXPRESS',
        description: 'Giao hàng trong 1-2 ngày làm việc',
        price: 50000,
        estimatedDays: '1-2 ngày',
        sortOrder: 2,
        isActive: true,
      },
      {
        name: 'Giao hàng hỏa tốc',
        code: 'SAME_DAY',
        description: 'Giao hàng trong ngày (nội thành)',
        price: 80000,
        estimatedDays: 'Trong ngày',
        minOrderAmount: 200000,
        sortOrder: 3,
        isActive: true,
      },
    ],
  });

  console.log('✅ Created shipping methods');

  // 9. Create Coupons
  await prisma.coupon.createMany({
    data: [
      {
        code: 'WELCOME10',
        type: 'PERCENTAGE',
        value: 10,
        minOrderAmount: 200000,
        maxDiscountAmount: 100000,
        usageLimitPerUser: 1,
        description: 'Giảm 10% cho khách hàng mới (tối đa 100k)',
        isActive: true,
      },
      {
        code: 'FREESHIP',
        type: 'FREE_SHIPPING',
        value: 0,
        minOrderAmount: 300000,
        description: 'Miễn phí vận chuyển cho đơn từ 300k',
        isActive: true,
      },
      {
        code: 'LUMI50K',
        type: 'FIXED_AMOUNT',
        value: 50000,
        minOrderAmount: 400000,
        usageLimit: 50,
        usageLimitPerUser: 1,
        description: 'Giảm 50.000đ cho đơn từ 400k',
        isActive: true,
      },
    ],
  });

  console.log('✅ Created coupons');

  console.log('🎉 Seed completed successfully!');
  console.log('\n📝 Login credentials:');
  console.log('   Email: admin@lumi.com');
  console.log('   Password: admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
