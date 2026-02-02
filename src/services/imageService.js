/**
 * Enhanced Image Service with Multi-Bucket Support
 * Handles upload, processing, and deletion across different bucket types
 * Optimized for Eyewear E-commerce with Virtual Try-On support
 */

import { s3 } from '../config/s3.js';
import { BUCKETS, PATHS, getBucketName, getFilePath } from '../config/minio-buckets.js';
import { getImageConfig } from '../config/image-types.js';
import { PutObjectCommand, DeleteObjectCommand, CopyObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import crypto from 'crypto';
import { encode } from 'blurhash';

class EnhancedImageService {
  constructor() {
    // CDN URL for public-facing URLs
    this.cdnUrl = (process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT || 'http://localhost:9000').trim();
  }

  /**
   * Generate unique filename with prefix
   */
  generateFilename(originalName, prefix = '') {
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const ext = originalName.split('.').pop().toLowerCase();
    const filename = `${timestamp}-${random}.${ext}`;
    return prefix ? `${prefix}/${filename}` : filename;
  }

  /**
   * Generate blurhash for image blur placeholder
   */
  async generateBlurhash(buffer) {
    try {
      const { data, info } = await sharp(buffer)
        .resize(32, 32, { fit: 'cover' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const blurhash = encode(
        new Uint8ClampedArray(data),
        info.width,
        info.height,
        4, // componentX
        4  // componentY
      );

      return blurhash;
    } catch (error) {
      console.error('Blurhash generation error:', error);
      return null;
    }
  }

  /**
   * Upload image using predefined image type config
   * @param {Buffer} buffer - Image buffer
   * @param {string} originalName - Original filename
   * @param {string} imageType - Image type from IMAGE_CONFIGS (e.g., 'PRODUCT_MAIN', 'BRAND_LOGO')
   * @param {object} overrides - Override default config options
   * @returns {Promise<object>} Image metadata
   */
  async uploadByType(buffer, originalName, imageType, overrides = {}) {
    const config = getImageConfig(imageType);
    
    return this.uploadImage(buffer, originalName, {
      ...config,
      ...overrides,
    });
  }

  /**
   * Upload image to specific bucket and path
   * @param {Buffer} buffer - Image buffer
   * @param {string} originalName - Original filename
   * @param {object} options - Upload options
   * @returns {Promise<object>} Image metadata
   */
  async uploadImage(buffer, originalName, options = {}) {
    const {
      bucketType = 'PRODUCTS', // PRODUCTS, CATEGORIES, STATIC, USERS
      pathType = 'MAIN',        // MAIN, THUMBNAILS, TEMP, etc.
      resize = { width: 1200, height: 1200, fit: 'inside' },
      quality = 85,
      format = 'webp',
      generateThumbnail = true,
      isTemp = false,
    } = options;

    try {
      // Get bucket and path configuration
      const bucketName = getBucketName(bucketType);
      const bucketConfig = BUCKETS[bucketType];

      // Process main image
      const processedImage = await sharp(buffer)
        .resize(resize.width, resize.height, { 
          fit: resize.fit, 
          withoutEnlargement: true 
        })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });

      const { data: imageBuffer, info } = processedImage;

      // Generate filename with appropriate path
      let mainPath = isTemp ? PATHS[bucketType].TEMP : PATHS[bucketType][pathType];
      if (!mainPath) mainPath = PATHS[bucketType].MAIN;
      
      const filename = this.generateFilename(originalName);
      const fullPath = `${mainPath}/${filename}`;

      // Upload to S3
      await s3.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: fullPath,
        Body: imageBuffer,
        ContentType: `image/${format}`,
        Metadata: {
          'original-name': originalName,
          'upload-date': new Date().toISOString(),
          'bucket-type': bucketType,
        },
      }));

      // Build public URL
      const imageUrl = bucketConfig.access === 'public'
        ? `${this.cdnUrl}/${bucketName}/${fullPath}`
        : null; // Private buckets need signed URLs

      // Generate thumbnail if requested
      let thumbnailUrl = null;
      if (generateThumbnail) {
        const thumbBuffer = await sharp(buffer)
          .resize(300, 300, { fit: 'cover' })
          .webp({ quality: 70 })
          .toBuffer();

        const thumbPath = `${mainPath}/thumbnails/${filename}`;
        
        await s3.send(new PutObjectCommand({
          Bucket: bucketName,
          Key: thumbPath,
          Body: thumbBuffer,
          ContentType: 'image/webp',
        }));

        thumbnailUrl = bucketConfig.access === 'public'
          ? `${this.cdnUrl}/${bucketName}/${thumbPath}`
          : null;
      }

      // Generate blurhash
      const blurhash = await this.generateBlurhash(buffer);

      console.log(`✅ Image uploaded to ${bucketName}/${fullPath}`);

      return {
        url: imageUrl,
        thumbnailUrl,
        filename: fullPath,
        bucket: bucketName,
        bucketType,
        width: info.width,
        height: info.height,
        size: info.size,
        format: info.format,
        blurhash,
      };
    } catch (error) {
      console.error('❌ Error uploading image:', error);
      throw new Error(`Image upload failed: ${error.message}`);
    }
  }

  /**
   * Upload product image (convenience method)
   */
  async uploadProductImage(buffer, originalName, options = {}) {
    return this.uploadImage(buffer, originalName, {
      bucketType: 'PRODUCTS',
      pathType: 'MAIN',
      ...options,
    });
  }

  /**
   * Upload category image (convenience method)
   */
  async uploadCategoryImage(buffer, originalName, options = {}) {
    return this.uploadImage(buffer, originalName, {
      bucketType: 'CATEGORIES',
      pathType: 'MAIN',
      resize: { width: 800, height: 600, fit: 'cover' },
      ...options,
    });
  }

  /**
   * Upload user avatar (convenience method)
   */
  async uploadUserAvatar(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'USER_AVATAR', options);
  }

  /**
   * Upload brand logo (convenience method)
   */
  async uploadBrandLogo(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'BRAND_LOGO', options);
  }

  /**
   * Upload category banner (convenience method)
   */
  async uploadCategoryBanner(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'CATEGORY_BANNER', options);
  }

  /**
   * Upload marketing banner (convenience method)
   */
  async uploadMarketingBanner(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'HOMEPAGE_SLIDER', options);
  }

  /**
   * Upload blog article image (convenience method)
   */
  async uploadBlogImage(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'BLOG_ARTICLE', options);
  }

  /**
   * Upload product zoom image (convenience method)
   */
  async uploadProductZoom(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'PRODUCT_ZOOM', options);
  }

  /**
   * Upload virtual try-on template (convenience method)
   */
  async uploadTryOnTemplate(buffer, originalName, is3D = false, options = {}) {
    const type = is3D ? 'TRYON_TEMPLATE_3D' : 'TRYON_TEMPLATE_2D';
    return this.uploadByType(buffer, originalName, type, options);
  }

  /**
   * Upload user face for virtual try-on (convenience method)
   */
  async uploadUserFace(buffer, originalName, userId, options = {}) {
    const filename = `user-${userId}-${Date.now()}.webp`;
    return this.uploadByType(buffer, filename, 'USER_FACE', options);
  }

  /**
   * Upload try-on result (convenience method)
   */
  async uploadTryOnResult(buffer, originalName, userId, options = {}) {
    const filename = `tryon-${userId}-${Date.now()}.webp`;
    return this.uploadByType(buffer, filename, 'TRYON_RESULT', options);
  }

  /**
   * Upload customer review photo (convenience method)
   */
  async uploadReviewPhoto(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'REVIEW_PHOTO', options);
  }

  /**
   * Approve review photo (move from pending to public)
   */
  async approveReviewPhoto(filename) {
    try {
      const pendingBucket = getBucketName('REVIEWS_PENDING');
      const publicBucket = getBucketName('REVIEWS_PUBLIC');

      const newKey = filename.replace('pending/', 'customer-photos/');

      // Copy to public bucket
      await s3.send(new CopyObjectCommand({
        Bucket: publicBucket,
        CopySource: `${pendingBucket}/${filename}`,
        Key: newKey,
      }));

      // Delete from pending
      await this.deleteImage(filename, 'REVIEWS_PENDING');

      const bucketConfig = BUCKETS.REVIEWS_PUBLIC;
      const newUrl = `${this.cdnUrl}/${publicBucket}/${newKey}`;

      console.log(`✅ Review approved: ${filename} → ${newKey}`);

      return {
        url: newUrl,
        filename: newKey,
        bucket: publicBucket,
      };
    } catch (error) {
      console.error('❌ Error approving review:', error);
      throw error;
    }
  }

  /**
   * Upload delivery proof photo (convenience method)
   */
  async uploadDeliveryProof(buffer, originalName, orderId, options = {}) {
    const filename = `order-${orderId}-${Date.now()}.webp`;
    return this.uploadByType(buffer, filename, 'DELIVERY_PROOF', options);
  }

  /**
   * Upload admin QC photo (convenience method)
   */
  async uploadQCPhoto(buffer, originalName, options = {}) {
    return this.uploadByType(buffer, originalName, 'ADMIN_QC', options);
  }

  /**
   * Upload multiple images
   */
  async uploadMultiple(files, options = {}) {
    if (!files || files.length === 0) return [];

    const uploadPromises = files.map(file => 
      this.uploadImage(file.buffer, file.originalname, options)
    );

    try {
      const results = await Promise.all(uploadPromises);
      console.log(`✅ Uploaded ${results.length} images`);
      return results;
    } catch (error) {
      console.error('❌ Error uploading multiple images:', error);
      throw error;
    }
  }

  /**
   * Delete image from S3
   */
  async deleteImage(filename, bucketType = 'PRODUCTS') {
    if (!filename) return false;

    try {
      const bucketName = getBucketName(bucketType);

      await s3.send(new DeleteObjectCommand({
        Bucket: bucketName,
        Key: filename,
      }));

      // Try to delete thumbnail
      const thumbPath = filename.replace(/\/([^/]+)$/, '/thumbnails/$1');
      await s3.send(new DeleteObjectCommand({
        Bucket: bucketName,
        Key: thumbPath,
      })).catch(() => {}); // Ignore if doesn't exist

      console.log(`✅ Image deleted: ${filename}`);
      return true;
    } catch (error) {
      console.error('❌ Error deleting image:', error);
      return false;
    }
  }

  /**
   * Delete multiple images
   */
  async deleteMultiple(filenames, bucketType = 'PRODUCTS') {
    if (!filenames || filenames.length === 0) return [];

    const deletePromises = filenames.map(filename => 
      this.deleteImage(filename, bucketType)
    );
    
    const results = await Promise.all(deletePromises);
    const successCount = results.filter(r => r).length;
    console.log(`✅ Deleted ${successCount}/${filenames.length} images`);
    
    return results;
  }

  /**
   * Move image to archive (soft delete)
   */
  async archiveImage(filename, bucketType = 'PRODUCTS') {
    if (!filename) return false;

    try {
      const bucketName = getBucketName(bucketType);
      const archivedPath = filename.replace(/^[^/]+\//, 'archived/');

      // Copy to archived location
      await s3.send(new CopyObjectCommand({
        Bucket: bucketName,
        CopySource: `${bucketName}/${filename}`,
        Key: archivedPath,
      }));

      // Delete original
      await s3.send(new DeleteObjectCommand({
        Bucket: bucketName,
        Key: filename,
      }));

      console.log(`✅ Image archived: ${filename} → ${archivedPath}`);
      return true;
    } catch (error) {
      console.error('❌ Error archiving image:', error);
      return false;
    }
  }

  /**
   * Extract filename from URL
   */
  extractFilename(url) {
    if (!url) return null;
    
    try {
      // Handle both formats:
      // http://localhost:9000/bucket/path/file.webp
      // /bucket/path/file.webp
      
      const urlObj = new URL(url, this.cdnUrl);
      const pathname = urlObj.pathname;
      
      // Remove leading slash and bucket name
      const parts = pathname.split('/').filter(p => p);
      
      // Remove bucket name (first part)
      parts.shift();
      
      return parts.join('/');
    } catch (error) {
      console.error('Error extracting filename:', error);
      return null;
    }
  }

  /**
   * Health check for S3 connection
   */
  async healthCheck() {
    try {
      const bucketName = getBucketName('PRODUCTS');
      
      await s3.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: 'health-check.txt',
        Body: 'OK',
      }));

      await s3.send(new DeleteObjectCommand({
        Bucket: bucketName,
        Key: 'health-check.txt',
      }));

      console.log('✅ S3 health check passed');
      return true;
    } catch (error) {
      console.error('❌ S3 health check failed:', error);
      return false;
    }
  }
}

export default new EnhancedImageService();
