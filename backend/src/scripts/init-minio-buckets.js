/**
 * MinIO Bucket Initialization Script
 * Run this script to setup all required buckets for the application
 * 
 * Usage:
 *   npm run minio:init
 *   OR
 *   node src/scripts/init-minio-buckets.js
 */

import dotenv from 'dotenv';
import { initializeBuckets, checkBucketsHealth } from '../config/minio-buckets.js';

dotenv.config();

async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('  MinIO Bucket Initialization Script');
  console.log('═══════════════════════════════════════════\n');

  console.log('🔧 Configuration:');
  console.log(`   Endpoint: ${process.env.S3_ENDPOINT}`);
  console.log(`   Region: ${process.env.S3_REGION}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}\n`);

  try {
    // Initialize all buckets
    const success = await initializeBuckets();

    if (!success) {
      console.error('\n❌ Bucket initialization completed with errors.');
      process.exit(1);
    }

    // Verify health
    console.log('\n🏥 Running health check...\n');
    const healthy = await checkBucketsHealth();

    if (healthy) {
      console.log('\n✅ All systems operational!\n');
      console.log('═══════════════════════════════════════════');
      console.log('  Setup Complete!');
      console.log('═══════════════════════════════════════════\n');
      process.exit(0);
    } else {
      console.error('\n⚠️  Some health checks failed. Please review.\n');
      process.exit(1);
    }
  } catch (error) {
    console.error('\n❌ Fatal error during initialization:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default main;
