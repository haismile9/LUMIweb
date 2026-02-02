/**
 * MinIO Bucket Configuration & Management
 * Production-ready bucket structure for scalable file storage
 */

import { s3 } from './s3.js';
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutBucketLifecycleConfigurationCommand,
  PutBucketVersioningCommand,
} from '@aws-sdk/client-s3';

// Bucket definitions with access policies
export const BUCKETS = {
  // PUBLIC BUCKETS - Accessible without auth
  PRODUCTS: {
    name: process.env.S3_BUCKET_PRODUCTS || 'lumi-products',
    access: 'public',
    description: 'Product images, videos, zoom details, color variants',
    corsAllowed: true,
    lifecycle: {
      temp: 1, // Delete temp files after 1 day
      archived: 90, // Move archived products after 90 days
    },
  },
  BRANDS: {
    name: process.env.S3_BUCKET_BRANDS || 'lumi-brands',
    access: 'public',
    description: 'Brand logos (Ray-Ban, Oakley, Gucci, etc)',
    corsAllowed: true,
  },
  CATEGORIES: {
    name: process.env.S3_BUCKET_CATEGORIES || 'lumi-categories',
    access: 'public',
    description: 'Category banners, lookbooks, campaign marketing',
    corsAllowed: true,
  },
  MARKETING: {
    name: process.env.S3_BUCKET_MARKETING || 'lumi-marketing',
    access: 'public',
    description: 'Banners, sliders, promotions, email templates, social thumbnails',
    corsAllowed: true,
    lifecycle: {
      temp: 7, // Delete expired campaign images after 7 days
    },
  },
  BLOG: {
    name: process.env.S3_BUCKET_BLOG || 'lumi-blog',
    access: 'public',
    description: 'Blog articles, infographics, seasonal lookbooks',
    corsAllowed: true,
  },
  TRYON_TEMPLATES: {
    name: process.env.S3_BUCKET_TRYON_TEMPLATES || 'lumi-tryon-templates',
    access: 'public',
    description: 'AR/3D models for virtual try-on feature',
    corsAllowed: true,
  },
  REVIEWS_PUBLIC: {
    name: process.env.S3_BUCKET_REVIEWS_PUBLIC || 'lumi-reviews',
    access: 'public',
    description: 'Approved customer review photos (UGC)',
    corsAllowed: true,
  },

  // PRIVATE BUCKETS - Require authentication
  USERS: {
    name: process.env.S3_BUCKET_USERS || 'lumi-users',
    access: 'private',
    description: 'User avatars, uploaded face photos for virtual try-on',
    corsAllowed: true,
    lifecycle: {
      temp: 30, // Delete unused face photos after 30 days
    },
  },
  TRYON_RESULTS: {
    name: process.env.S3_BUCKET_TRYON_RESULTS || 'lumi-tryon-results',
    access: 'private',
    description: 'Virtual try-on rendered results (contains user faces)',
    corsAllowed: true,
    lifecycle: {
      temp: 7, // Auto-delete try-on results after 7 days
    },
  },
  REVIEWS_PENDING: {
    name: process.env.S3_BUCKET_REVIEWS_PENDING || 'lumi-reviews-pending',
    access: 'private',
    description: 'Pending review photos awaiting moderation',
    corsAllowed: false,
    lifecycle: {
      temp: 30, // Delete unapproved reviews after 30 days
    },
  },
  ORDERS: {
    name: process.env.S3_BUCKET_ORDERS || 'lumi-orders',
    access: 'private',
    description: 'Order photos, delivery proofs, receipts',
    corsAllowed: false,
  },
  ADMIN: {
    name: process.env.S3_BUCKET_ADMIN || 'lumi-admin',
    access: 'private',
    description: 'Inventory photos, quality checks, import documents',
    corsAllowed: false,
  },
  BACKUPS: {
    name: process.env.S3_BUCKET_BACKUPS || 'lumi-backups',
    access: 'private',
    description: 'Database and file backups',
    corsAllowed: false,
  },
};

// File paths structure within buckets
export const PATHS = {
  PRODUCTS: {
    MAIN: 'products',           // Main product images
    ZOOM: 'products/zoom',      // High-res zoom images
    VARIANTS: 'products/variants', // Color/style variants
    VIDEOS: 'products/videos',  // Product demo videos
    THUMBNAILS: 'products/thumbnails',
    TEMP: 'temp',
    ARCHIVED: 'archived',
  },
  BRANDS: {
    LOGOS: 'logos',             // Brand logos (Ray-Ban, Oakley, etc)
    BANNERS: 'banners',         // Brand campaign banners
  },
  CATEGORIES: {
    MAIN: 'categories',         // Category images
    BANNERS: 'banners',         // Category banners
    LOOKBOOKS: 'lookbooks',     // Campaign lookbooks
    COLLECTIONS: 'collections', // Collections
  },
  MARKETING: {
    HOMEPAGE: 'homepage',       // Homepage sliders/banners
    PROMOTIONS: 'promotions',   // Flash sales, deals
    EMAIL: 'email-templates',   // Email marketing
    SOCIAL: 'social-media',     // Social media thumbnails
    SEASONAL: 'seasonal',       // Seasonal campaigns
  },
  BLOG: {
    ARTICLES: 'articles',       // Blog article images
    INFOGRAPHICS: 'infographics', // Infographics
    GUIDES: 'guides',           // How-to guides
    LOOKBOOKS: 'lookbooks',     // Seasonal lookbooks
  },
  TRYON_TEMPLATES: {
    MODELS_2D: '2d-models',     // 2D glasses images for overlay
    MODELS_3D: '3d-models',     // 3D models for AR
    MASKS: 'face-masks',        // Face detection masks/templates
  },
  TRYON_RESULTS: {
    RENDERS: 'renders',         // Final try-on images
    TEMP: 'temp',               // Temporary processing files
  },
  REVIEWS_PUBLIC: {
    PHOTOS: 'customer-photos',  // Approved customer photos
    THUMBNAILS: 'thumbnails',   // Review photo thumbnails
  },
  REVIEWS_PENDING: {
    UPLOADS: 'pending',         // Awaiting moderation
  },
  USERS: {
    AVATARS: 'avatars',         // User profile pictures
    FACES: 'faces',             // Uploaded faces for try-on
    DOCUMENTS: 'documents',     // Prescription documents, etc
  },
  ORDERS: {
    DELIVERY: 'delivery-proofs', // Delivery proof photos
    RECEIPTS: 'receipts',       // Order receipts
    INVOICES: 'invoices',       // Tax invoices
    HISTORY: 'order-history',   // Order history photos
  },
  ADMIN: {
    INVENTORY: 'inventory',     // Stock photos
    QC: 'quality-control',      // QC inspection photos
    IMPORTS: 'import-documents', // Import receipts/docs
    REPORTS: 'reports',         // Report attachments
  },
};

/**
 * Generate public bucket policy (read-only)
 */
function getPublicBucketPolicy(bucketName) {
  return JSON.stringify({
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Allow',
        Principal: { AWS: ['*'] },
        Action: ['s3:GetObject'],
        Resource: [`arn:aws:s3:::${bucketName}/*`],
      },
    ],
  });
}

/**
 * Generate private bucket policy (authenticated only)
 */
function getPrivateBucketPolicy(bucketName) {
  return JSON.stringify({
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Deny',
        Principal: { AWS: ['*'] },
        Action: ['s3:GetObject'],
        Resource: [`arn:aws:s3:::${bucketName}/*`],
      },
    ],
  });
}

/**
 * CORS configuration for buckets
 */
function getCORSConfiguration() {
  return {
    CORSRules: [
      {
        AllowedHeaders: ['*'],
        AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
        AllowedOrigins: [
          process.env.FRONTEND_URL || 'http://localhost:3000',
          process.env.ADMIN_URL || 'http://localhost:3001',
          'http://localhost:5002', // Backend
        ],
        ExposeHeaders: ['ETag'],
        MaxAgeSeconds: 3000,
      },
    ],
  };
}

/**
 * Lifecycle configuration for automatic cleanup
 */
function getLifecycleConfiguration(tempDays = 1, archivedDays = 90) {
  return {
    Rules: [
      {
        Id: 'DeleteTempFiles',
        Status: 'Enabled',
        Filter: { Prefix: 'temp/' },
        Expiration: { Days: tempDays },
      },
      {
        Id: 'TransitionArchivedFiles',
        Status: 'Enabled',
        Filter: { Prefix: 'archived/' },
        Transitions: [
          {
            Days: archivedDays,
            StorageClass: 'GLACIER', // If MinIO supports it
          },
        ],
      },
    ],
  };
}

/**
 * Check if bucket exists
 */
async function bucketExists(bucketName) {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucketName }));
    return true;
  } catch (error) {
    if (error.name === 'NotFound') {
      return false;
    }
    throw error;
  }
}

/**
 * Create a single bucket with configuration
 */
async function createBucket(bucketConfig) {
  const { name, access, lifecycle, corsAllowed } = bucketConfig;

  try {
    // Check if exists
    const exists = await bucketExists(name);
    if (exists) {
      console.log(`✅ Bucket already exists: ${name}`);
      return true;
    }

    // Create bucket
    await s3.send(
      new CreateBucketCommand({
        Bucket: name,
      })
    );
    console.log(`✅ Created bucket: ${name}`);

    // Set bucket policy (public/private)
    const policy = access === 'public' 
      ? getPublicBucketPolicy(name) 
      : getPrivateBucketPolicy(name);

    await s3.send(
      new PutBucketPolicyCommand({
        Bucket: name,
        Policy: policy,
      })
    );
    console.log(`✅ Set ${access} policy for: ${name}`);

    // Enable versioning for important buckets
    if (access === 'private' || name.includes('products')) {
      await s3.send(
        new PutBucketVersioningCommand({
          Bucket: name,
          VersioningConfiguration: {
            Status: 'Enabled',
          },
        })
      );
      console.log(`✅ Enabled versioning for: ${name}`);
    }

    // Set lifecycle rules if configured
    if (lifecycle) {
      try {
        await s3.send(
          new PutBucketLifecycleConfigurationCommand({
            Bucket: name,
            LifecycleConfiguration: getLifecycleConfiguration(
              lifecycle.temp,
              lifecycle.archived
            ),
          })
        );
        console.log(`✅ Set lifecycle rules for: ${name}`);
      } catch (error) {
        console.warn(`⚠️  Lifecycle not supported: ${error.message}`);
      }
    }

    return true;
  } catch (error) {
    console.error(`❌ Error creating bucket ${name}:`, error.message);
    throw error;
  }
}

/**
 * Initialize all buckets
 */
export async function initializeBuckets() {
  console.log('\n🚀 Initializing MinIO buckets...\n');

  const results = [];

  for (const [key, config] of Object.entries(BUCKETS)) {
    try {
      const success = await createBucket(config);
      results.push({ bucket: config.name, success });
    } catch (error) {
      results.push({ bucket: config.name, success: false, error: error.message });
    }
  }

  console.log('\n📊 Bucket Initialization Summary:');
  console.table(results);

  const allSuccess = results.every((r) => r.success);
  if (allSuccess) {
    console.log('\n✅ All buckets initialized successfully!\n');
  } else {
    console.warn('\n⚠️  Some buckets failed to initialize. Check logs above.\n');
  }

  return allSuccess;
}

/**
 * Health check for all buckets
 */
export async function checkBucketsHealth() {
  console.log('\n🏥 Checking bucket health...\n');

  const results = [];

  for (const [key, config] of Object.entries(BUCKETS)) {
    try {
      const exists = await bucketExists(config.name);
      results.push({
        bucket: config.name,
        status: exists ? '✅ OK' : '❌ Missing',
        access: config.access,
      });
    } catch (error) {
      results.push({
        bucket: config.name,
        status: '❌ Error',
        error: error.message,
      });
    }
  }

  console.table(results);

  return results.every((r) => r.status === '✅ OK');
}

/**
 * Get bucket name by type
 */
export function getBucketName(type) {
  const bucket = BUCKETS[type.toUpperCase()];
  if (!bucket) {
    throw new Error(`Unknown bucket type: ${type}`);
  }
  return bucket.name;
}

/**
 * Get full path for file
 */
export function getFilePath(bucketType, pathType, filename) {
  const paths = PATHS[bucketType.toUpperCase()];
  if (!paths) {
    throw new Error(`Unknown bucket type: ${bucketType}`);
  }

  const basePath = paths[pathType.toUpperCase()];
  if (!basePath) {
    throw new Error(`Unknown path type: ${pathType}`);
  }

  return `${basePath}/${filename}`;
}

export default {
  BUCKETS,
  PATHS,
  initializeBuckets,
  checkBucketsHealth,
  getBucketName,
  getFilePath,
};
