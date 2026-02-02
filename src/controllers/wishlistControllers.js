import prisma from '../config/db.js';

// GET WISHLIST - GET /api/wishlist
export const getWishlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 20 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [wishlistItems, total] = await Promise.all([
            prisma.wishlistItem.findMany({
                where: { userId },
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' },
                include: {
                    product: {
                        include: {
                            images: {
                                take: 1,
                                orderBy: { position: 'asc' },
                            },
                            variants: {
                                take: 1,
                                orderBy: { position: 'asc' },
                            },
                        },
                    },
                },
            }),
            prisma.wishlistItem.count({ where: { userId } }),
        ]);

        res.status(200).json({
            data: wishlistItems,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (error) {
        console.error('Error fetching wishlist:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// ADD TO WISHLIST - POST /api/wishlist
export const addToWishlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId } = req.body;

        if (!productId) {
            return res.status(400).json({ message: 'Product ID is required' });
        }

        // Check if product exists
        const product = await prisma.product.findUnique({
            where: { id: productId },
        });

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Check if already in wishlist
        const existingItem = await prisma.wishlistItem.findUnique({
            where: {
                userId_productId: {
                    userId,
                    productId,
                },
            },
        });

        if (existingItem) {
            return res.status(400).json({
                message: 'Product already in wishlist',
                item: existingItem,
            });
        }

        // Add to wishlist
        const wishlistItem = await prisma.wishlistItem.create({
            data: {
                userId,
                productId,
            },
            include: {
                product: {
                    include: {
                        images: {
                            take: 1,
                            orderBy: { position: 'asc' },
                        },
                        variants: {
                            take: 1,
                            orderBy: { position: 'asc' },
                        },
                    },
                },
            },
        });

        res.status(201).json({
            message: 'Product added to wishlist',
            item: wishlistItem,
        });
    } catch (error) {
        console.error('Error adding to wishlist:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// REMOVE FROM WISHLIST - DELETE /api/wishlist/:productId
export const removeFromWishlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId } = req.params;

        const wishlistItem = await prisma.wishlistItem.findUnique({
            where: {
                userId_productId: {
                    userId,
                    productId,
                },
            },
        });

        if (!wishlistItem) {
            return res.status(404).json({ message: 'Item not found in wishlist' });
        }

        await prisma.wishlistItem.delete({
            where: {
                userId_productId: {
                    userId,
                    productId,
                },
            },
        });

        res.status(200).json({ message: 'Product removed from wishlist' });
    } catch (error) {
        console.error('Error removing from wishlist:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// CLEAR WISHLIST - DELETE /api/wishlist
export const clearWishlist = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await prisma.wishlistItem.deleteMany({
            where: { userId },
        });

        res.status(200).json({
            message: 'Wishlist cleared successfully',
            deletedCount: result.count,
        });
    } catch (error) {
        console.error('Error clearing wishlist:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// CHECK IF IN WISHLIST - GET /api/wishlist/check/:productId
export const checkWishlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId } = req.params;

        const item = await prisma.wishlistItem.findUnique({
            where: {
                userId_productId: {
                    userId,
                    productId,
                },
            },
        });

        res.status(200).json({
            inWishlist: !!item,
            item: item || null,
        });
    } catch (error) {
        console.error('Error checking wishlist:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
