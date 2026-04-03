import prisma from '../../config/db.js';
import imageService from '../../services/imageService.js';

/**
 * @desc    Lấy tất cả reviews (Admin)
 * @route   GET /api/reviews
 * @access  Admin
 */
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

/**
 * @desc    Duyệt review (Admin)
 * @route   PATCH /api/reviews/:id/moderate
 * @access  Admin
 */
export const moderateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, response } = req.body;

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

/**
 * @desc    Duyệt ảnh review (Admin)
 * @route   PATCH /api/reviews/photos/:filename/approve
 * @access  Admin
 */
export const approveReviewPhoto = async (req, res) => {
    try {
        const { filename } = req.params;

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

/**
 * @desc    Xóa ảnh review (Admin)
 * @route   DELETE /api/reviews/photos/:filename
 * @access  Admin
 */
export const deleteReviewPhoto = async (req, res) => {
    try {
        const { filename } = req.params;
        const { bucket } = req.query;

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
