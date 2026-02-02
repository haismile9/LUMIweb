// MinIO Migration Script
//Migrates existing images from old single-bucket structure to new multi-bucket structure

import dotenv from 'dotenv';
import { s3 } from '../config/s3.js';
import { getBucketName } from '../config/minio-buckets.js';
import { ListObjectsV2Command, CopyObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import prisma from '../config/db.js';

dotenv.config();

const OLD_BUCKET = process.env.S3_BUCKET || 'lumi';
const NEW_BUCKET = getBucketName('PRODUCTS');

async function listAllObjects(bucket, prefix = '') {
  const objects = [];
  let continuationToken;

  do {
    const command = new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    });

    const response = await s3.send(command);
    if (response.Contents) {
      objects.push(...response.Contents);
    }
    continuationToken = response.NextContinuationToken;
  } while (continuationToken);

  return objects;
}

async function migrateProductImages() {
  console.log('\n🔄 Migrating product images to new bucket structure...\n');

  try {
    // List all objects in old bucket
    const objects = await listAllObjects(OLD_BUCKET, 'product/');
    console.log(`Found ${objects.length} images in old bucket`);

    let successCount = 0;
    let errorCount = 0;

    for (const obj of objects) {
      const oldKey = obj.Key;
      
      // Determine new key based on filename
      let newKey;
      if (oldKey.includes('-thumb')) {
        newKey = oldKey.replace('product/', 'products/thumbnails/');
      } else {
        newKey = oldKey.replace('product/', 'products/');
      }

      try {
        console.log(`  Copying: ${oldKey} → ${newKey}`);

        // Copy to new bucket
        await s3.send(new CopyObjectCommand({
          Bucket: NEW_BUCKET,
          CopySource: `${OLD_BUCKET}/${oldKey}`,
          Key: newKey,
        }));

        successCount++;
      } catch (error) {
        console.error(`  ❌ Error copying ${oldKey}:`, error.message);
        errorCount++;
      }
    }

    console.log(`\n✅ Migration complete!`);
    console.log(`   Success: ${successCount}`);
    console.log(`   Errors: ${errorCount}`);

    return { successCount, errorCount };
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

async function updateDatabaseUrls() {
  console.log('\n🔄 Updating database URLs...\n');

  try {
    // Get all product images
    const images = await prisma.productImage.findMany();
    console.log(`Found ${images.length} images in database`);

    let updateCount = 0;

    for (const image of images) {
      const oldUrl = image.url;
      
      if (!oldUrl || !oldUrl.includes(OLD_BUCKET)) {
        continue;
      }

      // Replace bucket name and path
      const newUrl = oldUrl
        .replace(`/${OLD_BUCKET}/product/`, `/${NEW_BUCKET}/products/`)
        .replace(`/${OLD_BUCKET}/products/`, `/${NEW_BUCKET}/products/`);

      const newThumbnailUrl = image.thumbnailUrl
        ? image.thumbnailUrl
            .replace(`/${OLD_BUCKET}/product/`, `/${NEW_BUCKET}/products/thumbnails/`)
            .replace(`/${OLD_BUCKET}/products/`, `/${NEW_BUCKET}/products/thumbnails/`)
        : null;

      try {
        await prisma.productImage.update({
          where: { id: image.id },
          data: {
            url: newUrl,
            thumbnailUrl: newThumbnailUrl,
          },
        });

        console.log(`  ✅ Updated: ${image.id}`);
        updateCount++;
      } catch (error) {
        console.error(`  ❌ Error updating ${image.id}:`, error.message);
      }
    }

    console.log(`\n✅ Database update complete!`);
    console.log(`   Updated: ${updateCount} images`);

    return updateCount;
  } catch (error) {
    console.error('❌ Database update failed:', error);
    throw error;
  }
}

async function cleanupOldBucket() {
  console.log('\n🗑️  Cleaning up old bucket (OPTIONAL - run manually)...\n');
  console.log('⚠️  WARNING: This will DELETE all images from the old bucket!');
  console.log('⚠️  Only run this after verifying the migration was successful.\n');
  
  const readline = await import('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question('Type "DELETE" to confirm cleanup (or press Enter to skip): ', async (answer) => {
      rl.close();

      if (answer !== 'DELETE') {
        console.log('Cleanup skipped.');
        resolve(false);
        return;
      }

      try {
        const objects = await listAllObjects(OLD_BUCKET, 'product/');
        console.log(`Deleting ${objects.length} objects...`);

        let deleteCount = 0;
        for (const obj of objects) {
          await s3.send(new DeleteObjectCommand({
            Bucket: OLD_BUCKET,
            Key: obj.Key,
          }));
          deleteCount++;
        }

        console.log(`✅ Deleted ${deleteCount} objects from old bucket`);
        resolve(true);
      } catch (error) {
        console.error('❌ Cleanup failed:', error);
        resolve(false);
      }
    });
  });
}

async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('  MinIO Bucket Migration Script');
  console.log('═══════════════════════════════════════════\n');
  console.log(`Old bucket: ${OLD_BUCKET}`);
  console.log(`New bucket: ${NEW_BUCKET}\n`);

  try {
    // Step 1: Migrate files
    const { successCount, errorCount } = await migrateProductImages();

    if (errorCount > 0) {
      console.warn('\n⚠️  Some files failed to migrate. Please review errors above.');
    }

    // Step 2: Update database
    await updateDatabaseUrls();

    // Step 3: Optional cleanup (interactive)
    // await cleanupOldBucket();

    console.log('\n═══════════════════════════════════════════');
    console.log('  Migration Complete!');
    console.log('═══════════════════════════════════════════\n');
    console.log('Next steps:');
    console.log('1. Verify images are accessible at new URLs');
    console.log('2. Test upload/delete functionality');
    console.log('3. Run cleanup script if everything works');
    console.log('   npm run migrate:cleanup\n');
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default main;
