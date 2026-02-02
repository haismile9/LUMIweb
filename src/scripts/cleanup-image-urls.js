import prisma from '../config/db.js';

/**
 * Cleanup script to trim whitespace from image URLs
 */
async function cleanupImageUrls() {
  console.log('🧹 Starting image URL cleanup...');

  try {
    // Get all product images
    const images = await prisma.productImage.findMany({
      select: {
        id: true,
        url: true,
        thumbnailUrl: true,
      },
    });

    console.log(`Found ${images.length} images to check`);

    let updatedCount = 0;

    // Update each image that has trailing whitespace
    for (const image of images) {
      const needsUpdate = 
        image.url !== image.url.trim() || 
        (image.thumbnailUrl && image.thumbnailUrl !== image.thumbnailUrl.trim());

      if (needsUpdate) {
        await prisma.productImage.update({
          where: { id: image.id },
          data: {
            url: image.url.trim(),
            thumbnailUrl: image.thumbnailUrl ? image.thumbnailUrl.trim() : null,
          },
        });
        updatedCount++;
        console.log(`✅ Updated image ${image.id}`);
      }
    }

    console.log(`\n✨ Cleanup complete! Updated ${updatedCount} images`);
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the cleanup
cleanupImageUrls()
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });
