import { s3 } from '../config/s3.js';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import crypto from 'crypto';
import { encode } from 'blurhash';

class ImageService {
  constructor() {
    this.bucketName = (process.env.S3_BUCKET || process.env.S3_BUCKET_NAME || 'lumi').trim();
    // Use S3_PUBLIC_URL for public-facing URLs, fallback to S3_ENDPOINT
    this.cdnUrl = (process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT || 'http://localhost:9000').trim();
  }

  /**
   * Generate unique filename
   */
  generateFilename(originalName, prefix = 'product') {
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const ext = originalName.split('.').pop().toLowerCase();
    return `${prefix}/${timestamp}-${random}.${ext}`;
  }

  /**
   * Generate blurhash for image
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
   * Upload single image to S3 with processing
   * @param {Buffer} buffer - Image buffer from multer
   * @param {string} originalName - Original filename
   * @param {object} options - Processing options
   * @returns {Promise<object>} Image data (url, width, height, blurhash, etc.)
   */
  async uploadImage(buffer, originalName, options = {}) {
    const {
      resize = { width: 1200, height: 1200, fit: 'inside' },
      quality = 85,
      format = 'webp',
      generateThumbnail = true,
    } = options;

    try {
      // Process main image with sharp
      const processedImage = await sharp(buffer)
        .resize(resize.width, resize.height, { 
          fit: resize.fit, 
          withoutEnlargement: true 
        })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });

      const { data: imageBuffer, info } = processedImage;

      // Generate filename
      const filename = this.generateFilename(originalName);

      // Upload to S3
      await s3.send(new PutObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
        Body: imageBuffer,
        ContentType: `image/${format}`,
      }));

      const imageUrl = `${this.cdnUrl}/${this.bucketName}/${filename}`.trim();

      // Generate thumbnail
      let thumbnailUrl = null;
      if (generateThumbnail) {
        const thumbBuffer = await sharp(buffer)
          .resize(300, 300, { fit: 'cover' })
          .webp({ quality: 70 })
          .toBuffer();

        const thumbFilename = filename.replace(/\.(webp|jpg|jpeg|png)$/i, '-thumb.webp');
        
        await s3.send(new PutObjectCommand({
          Bucket: this.bucketName,
          Key: thumbFilename,
          Body: thumbBuffer,
          ContentType: 'image/webp',
        }));

        thumbnailUrl = `${this.cdnUrl}/${this.bucketName}/${thumbFilename}`.trim();
      }

      // Generate blurhash for blur placeholder
      const blurhash = await this.generateBlurhash(buffer);

      console.log(`✅ Image uploaded: ${filename}`);

      return {
        url: imageUrl,
        thumbnailUrl,
        filename,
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
  async deleteImage(filename) {
    if (!filename) return false;

    try {
      await s3.send(new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
      }));

      // Also delete thumbnail
      const thumbFilename = filename.replace(/\.(webp|jpg|jpeg|png)$/i, '-thumb.webp');
      await s3.send(new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: thumbFilename,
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
  async deleteMultiple(filenames) {
    if (!filenames || filenames.length === 0) return [];

    const deletePromises = filenames.map(filename => 
      this.deleteImage(filename)
    );
    
    const results = await Promise.all(deletePromises);
    const successCount = results.filter(r => r).length;
    console.log(`✅ Deleted ${successCount}/${filenames.length} images`);
    
    return results;
  }

  /**
   * Extract filename from full URL
   * Example: http://localhost:9000/products/product/123-abc.webp -> product/123-abc.webp
   */
  extractFilename(url) {
    if (!url) return null;
    
    try {
      // Remove CDN URL and bucket name
      const urlWithoutBase = url.replace(this.cdnUrl, '').replace(`/${this.bucketName}/`, '');
      
      // Handle both formats:
      // 1. /products/product/xxx.webp
      // 2. product/xxx.webp
      const parts = urlWithoutBase.split('/');
      
      // If starts with /, remove it
      if (parts[0] === '') parts.shift();
      
      // If starts with bucket name, remove it
      if (parts[0] === this.bucketName) parts.shift();
      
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
      // Try to list buckets
      await s3.send(new PutObjectCommand({
        Bucket: this.bucketName,
        Key: 'health-check.txt',
        Body: 'OK',
      }));

      await s3.send(new DeleteObjectCommand({
        Bucket: this.bucketName,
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

export default new ImageService();
