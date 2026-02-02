/**
 * Example Usage: Image Upload for Eyewear E-commerce
 * Demonstrates all image upload scenarios
 */

import imageService from '../services/imageService.v2.js';
import fs from 'fs/promises';

// ============================================
// 1. PRODUCT IMAGES
// ============================================

async function uploadProductImages() {
  console.log('\n📸 Uploading Product Images...\n');

  // Main product photo (front view)
  const mainBuffer = await fs.readFile('./samples/rayban-aviator-front.jpg');
  const main = await imageService.uploadProductImage(mainBuffer, 'rayban-aviator-front.jpg');
  console.log('Main image:', main.url);

  // High-res zoom image (for detail inspection)
  const zoomBuffer = await fs.readFile('./samples/rayban-aviator-detail.jpg');
  const zoom = await imageService.uploadProductZoom(zoomBuffer, 'rayban-aviator-detail.jpg');
  console.log('Zoom image:', zoom.url);

  // Color variant (black version)
  const variantBuffer = await fs.readFile('./samples/rayban-aviator-black.jpg');
  const variant = await imageService.uploadByType(
    variantBuffer,
    'rayban-aviator-black.jpg',
    'PRODUCT_VARIANT'
  );
  console.log('Variant image:', variant.url);

  // Multiple angles
  const files = [
    { buffer: await fs.readFile('./samples/front.jpg'), originalname: 'front.jpg' },
    { buffer: await fs.readFile('./samples/side.jpg'), originalname: 'side.jpg' },
    { buffer: await fs.readFile('./samples/detail.jpg'), originalname: 'detail.jpg' },
  ];

  const results = await imageService.uploadMultiple(files, {
    bucketType: 'PRODUCTS',
    pathType: 'MAIN',
  });
  console.log(`Uploaded ${results.length} images`);
}

// ============================================
// 2. BRAND & CATEGORY
// ============================================

async function uploadBrandAssets() {
  console.log('\n🏷️  Uploading Brand Assets...\n');

  // Brand logo
  const logoBuffer = await fs.readFile('./samples/rayban-logo.png');
  const logo = await imageService.uploadBrandLogo(logoBuffer, 'rayban-logo.png');
  console.log('Brand logo:', logo.url);

  // Category banner
  const bannerBuffer = await fs.readFile('./samples/sunglasses-banner.jpg');
  const banner = await imageService.uploadCategoryBanner(bannerBuffer, 'sunglasses-banner.jpg');
  console.log('Category banner:', banner.url);

  // Lookbook
  const lookbookBuffer = await fs.readFile('./samples/summer-lookbook.jpg');
  const lookbook = await imageService.uploadByType(
    lookbookBuffer,
    'summer-2026-lookbook.jpg',
    'LOOKBOOK'
  );
  console.log('Lookbook:', lookbook.url);
}

// ============================================
// 3. MARKETING
// ============================================

async function uploadMarketingAssets() {
  console.log('\n📢 Uploading Marketing Assets...\n');

  // Homepage slider
  const sliderBuffer = await fs.readFile('./samples/hero-slider.jpg');
  const slider = await imageService.uploadMarketingBanner(sliderBuffer, 'hero-slider-jan2026.jpg');
  console.log('Hero slider:', slider.url);

  // Flash sale banner
  const promoBuffer = await fs.readFile('./samples/flash-sale.jpg');
  const promo = await imageService.uploadByType(
    promoBuffer,
    'flash-sale-jan2026.jpg',
    'PROMOTION_BANNER'
  );
  console.log('Promo banner:', promo.url);

  // Social media thumbnail
  const socialBuffer = await fs.readFile('./samples/social-post.jpg');
  const social = await imageService.uploadByType(
    socialBuffer,
    'facebook-post.jpg',
    'SOCIAL_THUMBNAIL'
  );
  console.log('Social thumbnail:', social.url);
}

// ============================================
// 4. BLOG CONTENT
// ============================================

async function uploadBlogContent() {
  console.log('\n📝 Uploading Blog Content...\n');

  // Article image
  const articleBuffer = await fs.readFile('./samples/blog-article.jpg');
  const article = await imageService.uploadBlogImage(articleBuffer, 'how-to-choose-glasses.jpg');
  console.log('Blog article:', article.url);

  // Infographic
  const infoBuffer = await fs.readFile('./samples/infographic.jpg');
  const infographic = await imageService.uploadByType(
    infoBuffer,
    'face-shapes-guide.jpg',
    'BLOG_INFOGRAPHIC'
  );
  console.log('Infographic:', infographic.url);
}

// ============================================
// 5. VIRTUAL TRY-ON
// ============================================

async function virtualTryOnWorkflow() {
  console.log('\n🕶️  Virtual Try-On Workflow...\n');

  const userId = 'user123';

  // Step 1: Upload try-on template (2D)
  const templateBuffer = await fs.readFile('./samples/glasses-template.png');
  const template = await imageService.uploadTryOnTemplate(
    templateBuffer,
    'rayban-aviator-template.png',
    false // 2D template
  );
  console.log('Try-on template:', template.url);

  // Step 2: User uploads face photo
  const faceBuffer = await fs.readFile('./samples/user-face.jpg');
  const face = await imageService.uploadUserFace(faceBuffer, 'selfie.jpg', userId);
  console.log('User face (private):', face.filename);

  // Step 3: Process try-on (simulate AR rendering)
  console.log('Processing virtual try-on...');
  await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate processing

  // Step 4: Upload result
  const resultBuffer = await fs.readFile('./samples/tryon-result.jpg');
  const result = await imageService.uploadTryOnResult(resultBuffer, 'result.jpg', userId);
  console.log('Try-on result (private):', result.filename);

  // Note: Results are private and auto-deleted after 7 days
}

// ============================================
// 6. USER GENERATED CONTENT
// ============================================

async function userGeneratedContent() {
  console.log('\n👥 User Generated Content...\n');

  // Upload avatar
  const avatarBuffer = await fs.readFile('./samples/user-avatar.jpg');
  const avatar = await imageService.uploadUserAvatar(avatarBuffer, 'avatar.jpg');
  console.log('User avatar (private):', avatar.filename);

  // Upload review photo (pending approval)
  const reviewBuffer = await fs.readFile('./samples/customer-review.jpg');
  const pending = await imageService.uploadReviewPhoto(reviewBuffer, 'customer-photo.jpg');
  console.log('Review photo (pending):', pending.filename);

  // Admin approves review
  const approved = await imageService.approveReviewPhoto(pending.filename);
  console.log('Review photo (approved, public):', approved.url);
}

// ============================================
// 7. ORDERS & DELIVERY
// ============================================

async function orderDocuments() {
  console.log('\n📦 Order Documents...\n');

  const orderId = 'ORD-2026-001';

  // Delivery proof
  const deliveryBuffer = await fs.readFile('./samples/delivery-proof.jpg');
  const proof = await imageService.uploadDeliveryProof(deliveryBuffer, 'delivery.jpg', orderId);
  console.log('Delivery proof (private):', proof.filename);
}

// ============================================
// 8. ADMIN OPERATIONS
// ============================================

async function adminOperations() {
  console.log('\n⚙️  Admin Operations...\n');

  // Inventory photo
  const inventoryBuffer = await fs.readFile('./samples/inventory-stock.jpg');
  const inventory = await imageService.uploadByType(
    inventoryBuffer,
    'inventory-sku-12345.jpg',
    'ADMIN_INVENTORY'
  );
  console.log('Inventory photo:', inventory.filename);

  // Quality control photo
  const qcBuffer = await fs.readFile('./samples/qc-inspection.jpg');
  const qc = await imageService.uploadQCPhoto(qcBuffer, 'qc-pass-sku-12345.jpg');
  console.log('QC photo:', qc.filename);
}

// ============================================
// 9. BATCH OPERATIONS
// ============================================

async function batchUpload() {
  console.log('\n📤 Batch Upload Example...\n');

  const productId = 'rayban-aviator-classic';

  // Upload all product images at once
  const files = [
    {
      buffer: await fs.readFile('./samples/front.jpg'),
      originalname: `${productId}-front.jpg`,
    },
    {
      buffer: await fs.readFile('./samples/side.jpg'),
      originalname: `${productId}-side.jpg`,
    },
    {
      buffer: await fs.readFile('./samples/back.jpg'),
      originalname: `${productId}-back.jpg`,
    },
    {
      buffer: await fs.readFile('./samples/detail.jpg'),
      originalname: `${productId}-detail.jpg`,
    },
  ];

  const results = await imageService.uploadMultiple(files, {
    bucketType: 'PRODUCTS',
    pathType: 'MAIN',
    quality: 90,
  });

  console.log(`✅ Uploaded ${results.length} images`);
  results.forEach((r, i) => {
    console.log(`  ${i + 1}. ${r.url}`);
  });
}

// ============================================
// 10. DELETE & ARCHIVE
// ============================================

async function deleteAndArchive() {
  console.log('\n🗑️  Delete & Archive Examples...\n');

  // Delete single image
  await imageService.deleteImage('products/old-product.webp', 'PRODUCTS');

  // Archive product (soft delete)
  await imageService.archiveImage('products/discontinued-product.webp', 'PRODUCTS');

  // Delete multiple images
  const filesToDelete = [
    'products/temp-1.webp',
    'products/temp-2.webp',
    'products/temp-3.webp',
  ];
  await imageService.deleteMultiple(filesToDelete, 'PRODUCTS');
}

// ============================================
// RUN ALL EXAMPLES
// ============================================

async function runAllExamples() {
  try {
    console.log('═══════════════════════════════════════════');
    console.log('  Eyewear E-commerce Image Upload Examples');
    console.log('═══════════════════════════════════════════');

    // Uncomment the functions you want to test
    // await uploadProductImages();
    // await uploadBrandAssets();
    // await uploadMarketingAssets();
    // await uploadBlogContent();
    // await virtualTryOnWorkflow();
    // await userGeneratedContent();
    // await orderDocuments();
    // await adminOperations();
    // await batchUpload();
    // await deleteAndArchive();

    console.log('\n✅ All examples completed!\n');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllExamples();
}

export default {
  uploadProductImages,
  uploadBrandAssets,
  uploadMarketingAssets,
  uploadBlogContent,
  virtualTryOnWorkflow,
  userGeneratedContent,
  orderDocuments,
  adminOperations,
  batchUpload,
  deleteAndArchive,
};
