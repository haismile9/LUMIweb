import prisma from '../config/db.js';
import imageService from '../services/imageService.js';

// CREATE REVIEW - POST /api/reviews
export const createReview = async (req, res) => {
    try {
        const { productId, rating, title, content, images } = req.body;
        const userId = req.user.id;

        // Validate rating
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5' });
        }

        // Check if product exists
        const product = await prisma.product.findUnique({
            where: { id: productId },
        });

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Check if user already reviewed this product
        const existingReview = await prisma.review.findFirst({
            where: {
                productId,
                userId,
            },
        });

        if (existingReview) {
            return res.status(400).json({
                message: 'You have already reviewed this product',
            });
        }

        // Check if user purchased this product (verified review)
        const purchasedOrder = await prisma.order.findFirst({
            where: {
                userId,
                status: 'DELIVERED',
                items: {
                    some: {
                        productId,
                    },
                },
            },
        });

        const isVerifiedPurchase = !!purchasedOrder;
        
        // Auto-approve reviews from verified purchases, otherwise pending
        const reviewStatus = isVerifiedPurchase ? 'APPROVED' : 'PENDING';

        const review = await prisma.review.create({
            data: {
                productId,
                userId,
                rating,
                title,
                content,
                images: images || [],
                verified: isVerifiedPurchase,
                status: reviewStatus, // Auto-approve for verified purchases
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                    },
                },
            },
        });

        const responseMessage = isVerifiedPurchase 
            ? 'Review created and published successfully'
            : 'Review created successfully and is pending approval';

        res.status(201).json({
            message: responseMessage,
            review,
            autoApproved: isVerifiedPurchase,
        });
    } catch (error) {
        console.error('Error creating review:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET PRODUCT REVIEWS - GET /api/reviews/product/:productId
export const getProductReviews = async (req, res) => {
    try {
        const { productId } = req.params;
        const {
            page = 1,
            limit = 10,
            rating,
            verified,
            sort = 'recent',
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = {
            productId,
            status: 'APPROVED', // Only show approved reviews
        };

        if (rating) {
            where.rating = parseInt(rating);
        }

        if (verified === 'true') {
            where.verified = true;
        }

        // Sort options
        const sortMap = {
            recent: { createdAt: 'desc' },
            helpful: { helpful: 'desc' },
            rating_high: { rating: 'desc' },
            rating_low: { rating: 'asc' },
        };

        const [reviews, total, stats] = await Promise.all([
            prisma.review.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: sortMap[sort] || { createdAt: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true,
                        },
                    },
                },
            }),
            prisma.review.count({ where }),
            // Get rating statistics
            prisma.review.groupBy({
                by: ['rating'],
                where: {
                    productId,
                    status: 'APPROVED',
                },
                _count: {
                    rating: true,
                },
            }),
        ]);

        // Check if current user has any reviews for this product (including pending)
        let currentUserReview = null;
        if (req.user) {
            currentUserReview = await prisma.review.findFirst({
                where: {
                    productId,
                    userId: req.user.id,
                },
                select: {
                    id: true,
                    rating: true,
                    status: true,
                    createdAt: true,
                },
            });
        }

        // Calculate average rating
        const avgRating = await prisma.review.aggregate({
            where: {
                productId,
                status: 'APPROVED',
            },
            _avg: {
                rating: true,
            },
        });

        res.status(200).json({
            data: reviews,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
            stats: {
                averageRating: avgRating._avg.rating || 0,
                totalReviews: total,
                ratingDistribution: stats.reduce((acc, item) => {
                    acc[item.rating] = item._count.rating;
                    return acc;
                }, {}),
            },
            currentUserReview, // Include current user's review (if any)
        });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET MY REVIEWS - GET /api/reviews/me
export const getMyReviews = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 10 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: { userId },
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' },
                include: {
                    product: {
                        select: {
                            id: true,
                            title: true,
                            handle: true,
                            images: {
                                take: 1,
                                orderBy: { position: 'asc' },
                            },
                        },
                    },
                },
            }),
            prisma.review.count({ where: { userId } }),
        ]);

        res.status(200).json({
            data: reviews,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (error) {
        console.error('Error fetching user reviews:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// UPDATE REVIEW - PUT /api/reviews/:id
export const updateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, title, content, images } = req.body;
        const userId = req.user.id;

        const review = await prisma.review.findUnique({
            where: { id },
        });

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        if (review.userId !== userId) {
            return res.status(403).json({ message: 'You can only update your own reviews' });
        }

        const updatedReview = await prisma.review.update({
            where: { id },
            data: {
                rating: rating || review.rating,
                title: title !== undefined ? title : review.title,
                content: content !== undefined ? content : review.content,
                images: images !== undefined ? images : review.images,
                status: 'PENDING', // Reset to pending after edit
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                    },
                },
            },
        });

        res.status(200).json({
            message: 'Review updated successfully',
            review: updatedReview,
        });
    } catch (error) {
        console.error('Error updating review:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// DELETE REVIEW - DELETE /api/reviews/:id
export const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const isAdmin = req.user.role === 'ADMIN';

        const review = await prisma.review.findUnique({
            where: { id },
        });

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        // Only owner or admin can delete
        if (review.userId !== userId && !isAdmin) {
            return res.status(403).json({ message: 'Unauthorized to delete this review' });
        }

        await prisma.review.delete({
            where: { id },
        });

        res.status(200).json({ message: 'Review deleted successfully' });
    } catch (error) {
        console.error('Error deleting review:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// MARK REVIEW HELPFUL - POST /api/reviews/:id/helpful
export const markHelpful = async (req, res) => {
    try {
        const { id } = req.params;
        const { helpful } = req.body; // true = helpful, false = unhelpful

        const review = await prisma.review.findUnique({
            where: { id },
        });

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        const updatedReview = await prisma.review.update({
            where: { id },
            data: {
                helpful: helpful ? { increment: 1 } : review.helpful,
                unhelpful: !helpful ? { increment: 1 } : review.unhelpful,
            },
        });

        res.status(200).json({
            message: 'Vote recorded',
            review: updatedReview,
        });
    } catch (error) {
        console.error('Error marking review helpful:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// MODERATE REVIEW - PATCH /api/reviews/:id/moderate (Admin)
export const moderateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, response } = req.body; // status: APPROVED, REJECTED

        const validStatuses = ['PENDING', 'APPROVED', 'REJECTED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const review = await prisma.review.update({
            where: { id },
            data: {
                status,
                response: response || null,
                respondedAt: response ? new Date() : null,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                    },
                },
            },
        });

        res.status(200).json({
            message: 'Review moderated successfully',
            review,
        });
    } catch (error) {
        console.error('Error moderating review:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET ALL REVIEWS - GET /api/reviews (Admin)
export const getAllReviews = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            status,
            rating,
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = {};
        if (status) where.status = status;
        if (rating) where.rating = parseInt(rating);

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            avatar: true,
                        },
                    },
                    product: {
                        select: {
                            id: true,
                            title: true,
                            handle: true,
                        },
                    },
                },
            }),
            prisma.review.count({ where }),
        ]);

        res.status(200).json({
            data: reviews,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (error) {
        console.error('Error fetching all reviews:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// CHECK REVIEW STATUS FOR PRODUCTS - POST /api/reviews/check-status
export const checkReviewStatus = async (req, res) => {
    try {
        const { productIds } = req.body;
        const userId = req.user.id;

        if (!Array.isArray(productIds) || productIds.length === 0) {
            return res.status(400).json({ message: 'productIds array is required' });
        }

        // Get all reviews for these products by this user
        const reviews = await prisma.review.findMany({
            where: {
                userId,
                productId: {
                    in: productIds,
                },
            },
            select: {
                id: true,
                productId: true,
                rating: true,
                title: true,
                status: true,
                createdAt: true,
            },
        });

        // Create a map of productId -> review
        const reviewMap = {};
        reviews.forEach(review => {
            reviewMap[review.productId] = review;
        });

        res.status(200).json({
            data: reviewMap,
        });
    } catch (error) {
        console.error('Error checking review status:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// ===================================================================
// REVIEW PHOTOS MANAGEMENT (Multi-Bucket Support)
// ===================================================================

// UPLOAD REVIEW PHOTOS - POST /api/reviews/upload-photos
export const uploadReviewPhotos = async (req, res) => {
    try {
        const files = req.files;

        if (!files || files.length === 0) {
            return res.status(400).json({ message: 'No photos provided' });
        }

        // Limit to 5 photos max
        if (files.length > 5) {
            return res.status(400).json({ message: 'Maximum 5 photos allowed per review' });
        }

        // Upload to REVIEWS_PENDING bucket (awaiting moderation)
        const uploadPromises = files.map(file => 
            imageService.uploadReviewPhoto(file.buffer, file.originalname)
        );

        const results = await Promise.all(uploadPromises);

        // Format response with photo metadata
        const photos = results.map(result => ({
            filename: result.filename,
            url: result.url || null, // null for private buckets (pending)
            thumbnailUrl: result.thumbnailUrl,
            width: result.width,
            height: result.height,
            size: result.size,
            blurhash: result.blurhash,
            status: 'PENDING',
        }));

        res.status(200).json({
            message: `Uploaded ${photos.length} photo(s). Awaiting moderation before publishing.`,
            photos,
            pending: true,
        });
    } catch (error) {
        console.error('Error uploading review photos:', error);
        res.status(500).json({
            message: 'Failed to upload photos',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// APPROVE REVIEW PHOTO - PATCH /api/reviews/photos/:filename/approve (ADMIN)
export const approveReviewPhoto = async (req, res) => {
    try {
        const { filename } = req.params;

        // Move from REVIEWS_PENDING (private) to REVIEWS_PUBLIC (public)
        const result = await imageService.approveReviewPhoto(filename);

        res.status(200).json({
            message: 'Review photo approved and published',
            photo: {
                filename: result.filename,
                url: result.url,
                bucket: result.bucket,
                publicUrl: result.publicUrl,
            },
        });
    } catch (error) {
        console.error('Error approving review photo:', error);
        res.status(500).json({
            message: 'Failed to approve photo',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// DELETE REVIEW PHOTO - DELETE /api/reviews/photos/:filename
export const deleteReviewPhoto = async (req, res) => {
    try {
        const { filename } = req.params;
        const { bucket } = req.query; // 'pending' or 'public'

        // Determine which bucket to delete from
        const bucketType = bucket === 'public' ? 'REVIEWS_PUBLIC' : 'REVIEWS_PENDING';
        const deleted = await imageService.deleteImage(filename, bucketType);

        if (!deleted) {
            return res.status(404).json({ message: 'Photo not found or already deleted' });
        }

        res.status(200).json({
            message: 'Review photo deleted successfully',
            bucket: bucketType,
        });
    } catch (error) {
        console.error('Error deleting review photo:', error);
        res.status(500).json({
            message: 'Failed to delete photo',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
