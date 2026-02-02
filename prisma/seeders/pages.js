import { PrismaClient } from '@prisma/client';

/**
 * Seed Pages
 */
export async function seedPages(prisma) {
  console.log('📄 Seeding pages...');

  const about = await prisma.page.upsert({
    where: { handle: 'about' },
    update: {},
    create: {
      title: 'About Us',
      handle: 'about',
      body: 'Welcome to LUMI Store. We are committed to providing quality products.',
      bodySummary: 'Learn more about LUMI Store',
      status: 'PUBLISHED',
      seoTitle: 'About Us - LUMI Store',
      seoDescription: 'Learn more about our story',
    },
  });

  const terms = await prisma.page.upsert({
    where: { handle: 'terms' },
    update: {},
    create: {
      title: 'Terms of Service',
      handle: 'terms',
      body: 'Terms and conditions for using our store.',
      bodySummary: 'Read our terms',
      status: 'PUBLISHED',
    },
  });

  const privacy = await prisma.page.upsert({
    where: { handle: 'privacy' },
    update: {},
    create: {
      title: 'Privacy Policy',
      handle: 'privacy',
      body: 'Our privacy policy and how we handle your data.',
      bodySummary: 'Read our privacy policy',
      status: 'PUBLISHED',
    },
  });

  const shipping = await prisma.page.upsert({
    where: { handle: 'shipping' },
    update: {},
    create: {
      title: 'Shipping Information',
      handle: 'shipping',
      body: 'Information about our shipping policies and delivery times.',
      bodySummary: 'Shipping and delivery information',
      status: 'PUBLISHED',
    },
  });

  console.log('✅ Created pages:', about.title, terms.title, privacy.title, shipping.title);
  
  return { about, terms, privacy, shipping };
}
