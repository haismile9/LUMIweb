import prisma from '../config/db.js';

async function checkImageUrls() {
  const images = await prisma.productImage.findMany({
    select: {
      id: true,
      url: true,
      thumbnailUrl: true,
    },
  });

  console.log('Checking image URLs for whitespace:');
  images.forEach((img, index) => {
    console.log(`\nImage ${index + 1}:`);
    console.log(`  ID: ${img.id}`);
    console.log(`  URL: "${img.url}"`);
    console.log(`  URL length: ${img.url.length}`);
    console.log(`  Trimmed length: ${img.url.trim().length}`);
    console.log(`  Has whitespace: ${img.url !== img.url.trim()}`);
    
    if (img.thumbnailUrl) {
      console.log(`  Thumbnail URL: "${img.thumbnailUrl}"`);
      console.log(`  Thumbnail length: ${img.thumbnailUrl.length}`);
      console.log(`  Thumbnail trimmed length: ${img.thumbnailUrl.trim().length}`);
      console.log(`  Thumbnail has whitespace: ${img.thumbnailUrl !== img.thumbnailUrl.trim()}`);
    }
  });

  await prisma.$disconnect();
}

checkImageUrls();
