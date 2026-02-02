import prisma from '../config/db.js';
import imageService from './imageService.js';

class ProductService {
  /**
   * Transform product for response
   */
  transformProduct(product, includeReviews = false) {
    if (!product) return null;

    const featuredImage = product.images?.[0] || null;
    const minVariantPrice = product.variants?.length > 0
      ? Math.min(...product.variants.map(v => parseFloat(v.price)))
      : 0; 
    const maxVariantPrice = product.variants?.length > 0
      ? Math.max(...product.variants.map(v => parseFloat(v.price)))
      : 0;

    const transformed = {
      ...product,
      // Trim all image URLs in the images array
      images: product.images?.map(img => ({
        ...img,
        url: (img.url || '').trim(),
        thumbnailUrl: img.thumbnailUrl ? img.thumbnailUrl.trim() : null,
      })) || [],
      // Trim all image URLs in variant images
      variants: product.variants?.map(variant => ({
        ...variant,
        images: variant.images?.map(img => ({
          ...img,
          url: (img.url || '').trim(),
          thumbnailUrl: img.thumbnailUrl ? img.thumbnailUrl.trim() : null,
        })) || [],
      })) || [],
      // Include product options for variant selection
      options: product.options?.map(option => ({
        ...option,
        values: option.values || [],
      })) || [],
      featuredImage: featuredImage ? {
        url: (featuredImage.url || '').trim(),
        thumbnailUrl: (featuredImage.thumbnailUrl || '').trim(),
        altText: featuredImage.altText,
        width: featuredImage.width,
        height: featuredImage.height,
        blurhash: featuredImage.blurhash,
      } : null,
      priceRange: {
        minVariantPrice: {
          amount: minVariantPrice.toString(),
          currencyCode: product.currencyCode || 'VND',
        },
        maxVariantPrice: {
          amount: maxVariantPrice.toString(),
          currencyCode: product.currencyCode || 'VND',
        },
      },
      seo: {
        title: product.seoTitle || product.title,
        description: product.seoDescription || product.description,
      },
    };

    if (includeReviews && product.reviews) {
      const avgRating = product.reviews.length > 0
        ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
        : 0;
      
      transformed.reviews = {
        averageRating: avgRating,
        totalCount: product.reviews.length,
      };
    }

    return transformed;
  }

  /**
   * Transform multiple products
   */
  transformProducts(products, includeReviews = false) {
    if (!products || !Array.isArray(products)) return [];
    return products.map(p => this.transformProduct(p, includeReviews));
  }

  /**
   * Create product with image upload
   */
  async createProduct(data, files) {
    let uploadedImages = [];
    
    try {
      // Upload images to S3
      if (files && files.length > 0) {
        console.log(`📤 Uploading ${files.length} images to S3...`);
        uploadedImages = await imageService.uploadMultiple(files, {
          resize: { width: 1200, height: 1200, fit: 'inside' },
          quality: 85,
          generateThumbnail: true,
        });
      }

      // Prepare image data for database
      const imageData = uploadedImages.map((img, index) => ({
        url: img.url,
        thumbnailUrl: img.thumbnailUrl,
        altText: data.title,
        width: img.width,
        height: img.height,
        size: img.size,
        format: img.format,
        blurhash: img.blurhash,
        position: index,
      }));

      // Create product in database
      const product = await prisma.product.create({
        data: {
          ...data,
          images: imageData.length > 0 ? {
            create: imageData,
          } : undefined,
        },
        include: {
          category: true,
          images: { orderBy: { position: 'asc' } },
          variants: { orderBy: { position: 'asc' } },
          options: { include: { values: true } },
        },
      });

      console.log(`✅ Product created: ${product.title} (${product.id})`);
      return product;
    } catch (error) {
      console.error('❌ Error creating product:', error);
      
      // Rollback: Delete uploaded images if product creation fails
      if (uploadedImages.length > 0) {
        console.log('🔄 Rolling back: Deleting uploaded images...');
        const filenames = uploadedImages.map(img => img.filename);
        await imageService.deleteMultiple(filenames).catch(err => {
          console.error('Error during rollback:', err);
        });
      }
      
      throw error;
    }
  }

  /**
   * Update product with image handling
   */
  async updateProduct(id, data, files, existingImages = []) {
    let uploadedImages = [];
    let imagesToDelete = [];

    try {
      // Get current product to find images to delete
      const currentProduct = await prisma.product.findUnique({
        where: { id },
        include: { images: true },
      });

      if (!currentProduct) {
        throw new Error('Product not found');
      }

      // Find images to delete (images not in existingImages list)
      const existingImageIds = existingImages.map(img => img.id);
      imagesToDelete = currentProduct.images
        .filter(img => !existingImageIds.includes(img.id))
        .map(img => imageService.extractFilename(img.url))
        .filter(Boolean);

      console.log(`🗑️  Will delete ${imagesToDelete.length} old images`);

      // Upload new images
      if (files && files.length > 0) {
        console.log(`📤 Uploading ${files.length} new images...`);
        uploadedImages = await imageService.uploadMultiple(files, {
          resize: { width: 1200, height: 1200, fit: 'inside' },
          quality: 85,
          generateThumbnail: true,
        });
      }

      // Prepare new image data
      const newImageData = uploadedImages.map((img, index) => ({
        url: img.url,
        thumbnailUrl: img.thumbnailUrl,
        altText: data.title || currentProduct.title,
        width: img.width,
        height: img.height,
        size: img.size,
        format: img.format,
        blurhash: img.blurhash,
        position: existingImages.length + index,
      }));

      // Update product in database
      const product = await prisma.product.update({
        where: { id },
        data: {
          ...data,
          images: {
            // Delete old images from DB
            deleteMany: existingImageIds.length > 0 ? {
              id: { notIn: existingImageIds },
            } : undefined,
            // Create new images
            create: newImageData.length > 0 ? newImageData : undefined,
          },
        },
        include: {
          category: true,
          images: { orderBy: { position: 'asc' } },
          variants: { orderBy: { position: 'asc' } },
          options: { include: { values: true } },
        },
      });

      // Delete old images from S3 after successful DB update
      if (imagesToDelete.length > 0) {
        console.log('🗑️  Deleting old images from S3...');
        await imageService.deleteMultiple(imagesToDelete).catch(err => {
          console.error('Warning: Failed to delete some images from S3:', err);
        });
      }

      console.log(`✅ Product updated: ${product.title} (${product.id})`);
      return product;
    } catch (error) {
      console.error('❌ Error updating product:', error);
      
      // Rollback: Delete newly uploaded images if update fails
      if (uploadedImages.length > 0) {
        console.log('🔄 Rolling back: Deleting newly uploaded images...');
        const filenames = uploadedImages.map(img => img.filename);
        await imageService.deleteMultiple(filenames).catch(err => {
          console.error('Error during rollback:', err);
        });
      }
      
      throw error;
    }
  }

  /**
   * Delete product with images
   */
  async deleteProduct(id) {
    try {
      const product = await prisma.product.findUnique({
        where: { id },
        include: { images: true },
      });

      if (!product) {
        throw new Error('Product not found');
      }

      // Check if product is used in any orders
      const orderItemsCount = await prisma.orderItem.count({
        where: { productId: id }
      });

      if (orderItemsCount > 0) {
        throw new Error(
          `Cannot delete product. It is referenced in ${orderItemsCount} order(s). ` +
          'Please archive the product instead.'
        );
      }

      // Extract filenames from URLs
      const filenames = product.images
        .map(img => imageService.extractFilename(img.url))
        .filter(Boolean);

      console.log(`🗑️  Deleting product with ${filenames.length} images...`);

      // Delete product from database (cascades to images)
      await prisma.product.delete({
        where: { id },
      });

      // Delete images from S3
      if (filenames.length > 0) {
        await imageService.deleteMultiple(filenames).catch(err => {
          console.error('Warning: Failed to delete some images from S3:', err);
        });
      }

      console.log(`✅ Product deleted: ${product.title} (${id})`);
      return true;
    } catch (error) {
      console.error('❌ Error deleting product:', error);
      throw error;
    }
  }

  /**
   * Update variants for a product
   */
  async updateVariants(productId, variants) {
    if (!variants || !Array.isArray(variants)) return;

    try {
      // Get variant IDs from the new list
      const variantIds = variants.filter(v => v.id).map(v => v.id);
      
      // Delete old variants that are not in the new list
      if (variantIds.length > 0) {
        await prisma.productVariant.deleteMany({
          where: {
            productId,
            id: { notIn: variantIds },
          },
        });
      }

      // Update or create variants
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        const variantData = {
          title: variant.title,
          sku: variant.sku || null,
          price: parseFloat(variant.price) || 0,
          compareAtPrice: variant.compareAtPrice ? parseFloat(variant.compareAtPrice) : null,
          inventoryQuantity: parseInt(variant.inventoryQuantity) || 0,
          availableForSale: variant.availableForSale !== false,
          selectedOptions: variant.selectedOptions || [],
          position: i,
        };

        if (variant.id) {
          // Update existing variant
          await prisma.productVariant.update({
            where: { id: variant.id },
            data: variantData,
          });
        } else {
          // Create new variant
          await prisma.productVariant.create({
            data: {
              ...variantData,
              productId,
            },
          });
        }
      }

      console.log(`✅ Updated ${variants.length} variants`);
    } catch (error) {
      console.error('❌ Error updating variants:', error);
      throw error;
    }
  }
}

export default new ProductService();
