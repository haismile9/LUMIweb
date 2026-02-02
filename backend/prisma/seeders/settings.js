import { PrismaClient } from '@prisma/client';

/**
 * Seed Settings
 */
export async function seedSettings(prisma) {
  console.log('⚙️  Seeding settings...');

  const settings = [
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
      value: '1000000',
      type: 'number',
      description: 'Free shipping over 1,000,000₫',
    },
    {
      key: 'store_email',
      value: 'contact@lumi.com',
      type: 'string',
      description: 'Store contact email',
    },
    {
      key: 'store_phone',
      value: '+84 123 456 789',
      type: 'string',
      description: 'Store contact phone',
    },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }

  console.log('✅ Created settings:', settings.length, 'items');
}
