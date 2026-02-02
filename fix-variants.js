import prisma from './src/config/db.js';

async function fixProductVariants() {
  const productId = 'cmkviif9v00018ibnl63ino4b';
  
  try {
    console.log('🔧 Fixing product variants...\n');

    // Step 1: Create product option "Màu sắc"
    console.log('1️⃣ Creating product option "Màu sắc"...');
    const option = await prisma.productOption.create({
      data: {
        productId,
        name: 'Màu sắc',
        position: 0,
      },
    });
    console.log('✅ Option created:', option.id);

    // Step 2: Create option values
    console.log('\n2️⃣ Creating option values...');
    const values = await prisma.productOptionValue.createMany({
      data: [
        { optionId: option.id, name: 'Bạc', position: 0 },
        { optionId: option.id, name: 'Đen', position: 1 },
      ],
    });
    console.log('✅ Created', values.count, 'option values');

    // Step 3: Update variants with selectedOptions
    console.log('\n3️⃣ Updating variants with selectedOptions...');
    
    await prisma.productVariant.update({
      where: { id: 'cmkviif9v00028ibnmo044vc5' },
      data: {
        selectedOptions: [{ name: 'Màu sắc', value: 'Bạc' }],
      },
    });
    console.log('✅ Updated variant "Bạc"');

    await prisma.productVariant.update({
      where: { id: 'cmkviif9v00038ibnu4r3dkkg' },
      data: {
        selectedOptions: [{ name: 'Màu sắc', value: 'Đen' }],
      },
    });
    console.log('✅ Updated variant "Đen"');

    // Step 4: Verify
    console.log('\n4️⃣ Verifying changes...');
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        options: {
          include: { values: true },
        },
        variants: {
          select: {
            id: true,
            title: true,
            selectedOptions: true,
          },
        },
      },
    });

    console.log('\n📊 Product:', product.title);
    console.log('\n🎨 Options:');
    product.options.forEach(opt => {
      console.log(`  - ${opt.name}: [${opt.values.map(v => v.name).join(', ')}]`);
    });
    
    console.log('\n📦 Variants:');
    product.variants.forEach(v => {
      console.log(`  - ${v.title}: ${JSON.stringify(v.selectedOptions)}`);
    });

    console.log('\n✅ All done! Product variants fixed successfully!');
    console.log('\n🌐 Now refresh your frontend to see the variant selector.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixProductVariants();
