/**
 * Image Type Configurations for Eyewear E-commerce
 * Defines upload settings for different image types
 */

export const IMAGE_CONFIGS = {
  // ============================================
  // PRODUCT IMAGES
  // ============================================
  PRODUCT_MAIN: {
    bucketType: 'PRODUCTS',
    pathType: 'MAIN',
    resize: { width: 1600, height: 1600, fit: 'inside' },
    quality: 90,
    generateThumbnail: true,
    description: 'Main product photo (front, side, detail views)',
  },
  PRODUCT_ZOOM: {
    bucketType: 'PRODUCTS',
    pathType: 'ZOOM',
    resize: { width: 3000, height: 3000, fit: 'inside' },
    quality: 95,
    generateThumbnail: true,
    description: 'High-res zoom images for detail inspection',
  },
  PRODUCT_VARIANT: {
    bucketType: 'PRODUCTS',
    pathType: 'VARIANTS',
    resize: { width: 1200, height: 1200, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'Color/style variant photos',
  },
  PRODUCT_VIDEO_THUMBNAIL: {
    bucketType: 'PRODUCTS',
    pathType: 'VIDEOS',
    resize: { width: 1280, height: 720, fit: 'cover' },
    quality: 85,
    generateThumbnail: false,
    description: 'Video thumbnail',
  },

  // ============================================
  // BRAND & CATEGORY
  // ============================================
  BRAND_LOGO: {
    bucketType: 'BRANDS',
    pathType: 'LOGOS',
    resize: { width: 400, height: 400, fit: 'inside' },
    quality: 90,
    generateThumbnail: false,
    description: 'Brand logos (Ray-Ban, Oakley, etc)',
  },
  BRAND_BANNER: {
    bucketType: 'BRANDS',
    pathType: 'BANNERS',
    resize: { width: 1920, height: 600, fit: 'cover' },
    quality: 85,
    generateThumbnail: true,
    description: 'Brand campaign banners',
  },
  CATEGORY_IMAGE: {
    bucketType: 'CATEGORIES',
    pathType: 'MAIN',
    resize: { width: 800, height: 600, fit: 'cover' },
    quality: 85,
    generateThumbnail: true,
    description: 'Category listing images',
  },
  CATEGORY_BANNER: {
    bucketType: 'CATEGORIES',
    pathType: 'BANNERS',
    resize: { width: 1920, height: 500, fit: 'cover' },
    quality: 85,
    generateThumbnail: true,
    description: 'Category page banners',
  },
  LOOKBOOK: {
    bucketType: 'CATEGORIES',
    pathType: 'LOOKBOOKS',
    resize: { width: 1200, height: 1600, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'Campaign lookbook photos',
  },

  // ============================================
  // MARKETING
  // ============================================
  HOMEPAGE_SLIDER: {
    bucketType: 'MARKETING',
    pathType: 'HOMEPAGE',
    resize: { width: 1920, height: 800, fit: 'cover' },
    quality: 85,
    generateThumbnail: true,
    description: 'Homepage slider/hero images',
  },
  PROMOTION_BANNER: {
    bucketType: 'MARKETING',
    pathType: 'PROMOTIONS',
    resize: { width: 1200, height: 600, fit: 'cover' },
    quality: 80,
    generateThumbnail: true,
    description: 'Flash sale, deal banners',
  },
  EMAIL_TEMPLATE: {
    bucketType: 'MARKETING',
    pathType: 'EMAIL',
    resize: { width: 600, height: 800, fit: 'inside' },
    quality: 80,
    generateThumbnail: false,
    description: 'Email marketing images',
  },
  SOCIAL_THUMBNAIL: {
    bucketType: 'MARKETING',
    pathType: 'SOCIAL',
    resize: { width: 1200, height: 630, fit: 'cover' },
    quality: 85,
    generateThumbnail: false,
    description: 'Social media sharing thumbnails',
  },

  // ============================================
  // BLOG & CONTENT
  // ============================================
  BLOG_ARTICLE: {
    bucketType: 'BLOG',
    pathType: 'ARTICLES',
    resize: { width: 1200, height: 800, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'Blog article images',
  },
  BLOG_INFOGRAPHIC: {
    bucketType: 'BLOG',
    pathType: 'INFOGRAPHICS',
    resize: { width: 1000, height: 3000, fit: 'inside' },
    quality: 90,
    generateThumbnail: true,
    description: 'Infographics for blog posts',
  },
  BLOG_GUIDE: {
    bucketType: 'BLOG',
    pathType: 'GUIDES',
    resize: { width: 1200, height: 800, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'How-to guide images',
  },

  // ============================================
  // VIRTUAL TRY-ON
  // ============================================
  TRYON_TEMPLATE_2D: {
    bucketType: 'TRYON_TEMPLATES',
    pathType: 'MODELS_2D',
    resize: { width: 1000, height: 400, fit: 'inside' },
    quality: 95,
    generateThumbnail: false,
    description: '2D glasses overlay images',
  },
  TRYON_TEMPLATE_3D: {
    bucketType: 'TRYON_TEMPLATES',
    pathType: 'MODELS_3D',
    resize: false, // Don't resize 3D models
    quality: 100,
    generateThumbnail: false,
    description: '3D AR models',
  },
  USER_FACE: {
    bucketType: 'USERS',
    pathType: 'FACES',
    resize: { width: 1024, height: 1024, fit: 'cover' },
    quality: 85,
    generateThumbnail: false,
    description: 'User uploaded face for try-on',
  },
  TRYON_RESULT: {
    bucketType: 'TRYON_RESULTS',
    pathType: 'RENDERS',
    resize: { width: 1024, height: 1024, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'Virtual try-on result',
  },

  // ============================================
  // USER GENERATED CONTENT
  // ============================================
  USER_AVATAR: {
    bucketType: 'USERS',
    pathType: 'AVATARS',
    resize: { width: 400, height: 400, fit: 'cover' },
    quality: 85,
    generateThumbnail: false,
    description: 'User profile avatar',
  },
  REVIEW_PHOTO: {
    bucketType: 'REVIEWS_PENDING',
    pathType: 'UPLOADS',
    resize: { width: 1200, height: 1200, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'Customer review photo (pending approval)',
  },
  REVIEW_PHOTO_APPROVED: {
    bucketType: 'REVIEWS_PUBLIC',
    pathType: 'PHOTOS',
    resize: { width: 1200, height: 1200, fit: 'inside' },
    quality: 85,
    generateThumbnail: true,
    description: 'Approved customer review photo',
  },

  // ============================================
  // ORDERS & ADMIN
  // ============================================
  DELIVERY_PROOF: {
    bucketType: 'ORDERS',
    pathType: 'DELIVERY',
    resize: { width: 1200, height: 1600, fit: 'inside' },
    quality: 80,
    generateThumbnail: true,
    description: 'Delivery proof photo',
  },
  ADMIN_INVENTORY: {
    bucketType: 'ADMIN',
    pathType: 'INVENTORY',
    resize: { width: 1200, height: 1200, fit: 'inside' },
    quality: 80,
    generateThumbnail: true,
    description: 'Inventory stock photo',
  },
  ADMIN_QC: {
    bucketType: 'ADMIN',
    pathType: 'QC',
    resize: { width: 1600, height: 1600, fit: 'inside' },
    quality: 90,
    generateThumbnail: true,
    description: 'Quality control inspection photo',
  },
};

/**
 * Get image config by type
 */
export function getImageConfig(type) {
  const config = IMAGE_CONFIGS[type];
  if (!config) {
    throw new Error(`Unknown image type: ${type}`);
  }
  return config;
}

/**
 * Image type categories for easy lookup
 */
export const IMAGE_CATEGORIES = {
  PRODUCT: [
    'PRODUCT_MAIN',
    'PRODUCT_ZOOM',
    'PRODUCT_VARIANT',
    'PRODUCT_VIDEO_THUMBNAIL',
  ],
  BRAND_CATEGORY: [
    'BRAND_LOGO',
    'BRAND_BANNER',
    'CATEGORY_IMAGE',
    'CATEGORY_BANNER',
    'LOOKBOOK',
  ],
  MARKETING: [
    'HOMEPAGE_SLIDER',
    'PROMOTION_BANNER',
    'EMAIL_TEMPLATE',
    'SOCIAL_THUMBNAIL',
  ],
  BLOG: [
    'BLOG_ARTICLE',
    'BLOG_INFOGRAPHIC',
    'BLOG_GUIDE',
  ],
  TRYON: [
    'TRYON_TEMPLATE_2D',
    'TRYON_TEMPLATE_3D',
    'USER_FACE',
    'TRYON_RESULT',
  ],
  UGC: [
    'USER_AVATAR',
    'REVIEW_PHOTO',
    'REVIEW_PHOTO_APPROVED',
  ],
  ADMIN: [
    'DELIVERY_PROOF',
    'ADMIN_INVENTORY',
    'ADMIN_QC',
  ],
};

export default {
  IMAGE_CONFIGS,
  IMAGE_CATEGORIES,
  getImageConfig,
};
