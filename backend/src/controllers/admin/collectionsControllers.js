import prisma from '../../config/db.js';

/**
 * @desc    Tạo collection mới (Admin)
 * @route   POST /api/collections
 * @access  Admin
 */
export const createCollection = async (req, res) => {
    try {
        const {
            title,
            handle,
            description,
            imageUrl,
            imageAlt,
            isVisible,
            isFeatured,
            position,
            seoTitle,
            seoDescription,
        } = req.body;

        if (!title) {
            return res.status(400).json({
                message: 'Title là bắt buộc',
            });
        }

        const collectionHandle = handle || title.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        const existingCollection = await prisma.collection.findUnique({
            where: { handle: collectionHandle },
        });

        if (existingCollection) {
            return res.status(409).json({
                message: 'Handle đã tồn tại',
            });
        }

        const collection = await prisma.collection.create({
            data: {
                title,
                handle: collectionHandle,
                description: description || null,
                imageUrl: imageUrl || null,
                imageAlt: imageAlt || null,
                isVisible: isVisible !== false,
                isFeatured: isFeatured || false,
                position: position || 0,
                seoTitle: seoTitle || title,
                seoDescription: seoDescription || description,
                path: `/shop/${collectionHandle}`,
            },
        });

        res.status(201).json({
            message: 'Collection created successfully',
            collection,
        });
    } catch (error) {
        console.error('Lỗi khi tạo collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Thêm products vào collection (Admin)
 * @route   POST /api/collections/:id/products
 * @access  Admin
 */
export const addProductsToCollection = async (req, res) => {
    try {
        const { id } = req.params;
        const { productIds } = req.body;

        if (!Array.isArray(productIds) || productIds.length === 0) {
            return res.status(400).json({
                message: 'productIds phải là mảng không rỗng',
            });
        }

        const maxPosition = await prisma.collectionProduct.findFirst({
            where: { collectionId: id },
            orderBy: { position: 'desc' },
            select: { position: true },
        });

        const currentPosition = maxPosition?.position || 0;

        const collectionProducts = await prisma.$transaction(
            productIds.map((productId, index) =>
                prisma.collectionProduct.upsert({
                    where: {
                        collectionId_productId: {
                            collectionId: id,
                            productId,
                        },
                    },
                    create: {
                        collectionId: id,
                        productId,
                        position: currentPosition + index + 1,
                    },
                    update: {},
                })
            )
        );

        res.status(200).json({
            message: 'Products added to collection',
            count: collectionProducts.length,
        });
    } catch (error) {
        console.error('Lỗi khi thêm products vào collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Xóa products khỏi collection (Admin)
 * @route   DELETE /api/collections/:id/products
 * @access  Admin
 */
export const removeProductsFromCollection = async (req, res) => {
    try {
        const { id } = req.params;
        const { productIds } = req.body;

        if (!Array.isArray(productIds) || productIds.length === 0) {
            return res.status(400).json({
                message: 'productIds phải là mảng không rỗng',
            });
        }

        await prisma.collectionProduct.deleteMany({
            where: {
                collectionId: id,
                productId: { in: productIds },
            },
        });

        res.status(200).json({
            message: 'Products removed from collection',
        });
    } catch (error) {
        console.error('Lỗi khi xóa products khỏi collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Lấy collection theo ID (Admin)
 * @route   GET /api/collections/id/:id
 * @access  Admin
 */
export const getCollectionById = async (req, res) => {
    try {
        const { id } = req.params;

        const collection = await prisma.collection.findUnique({
            where: { id },
            include: {
                products: {
                    include: {
                        product: {
                            include: {
                                images: {
                                    take: 1,
                                    orderBy: { position: 'asc' },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!collection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        const productCount = await prisma.collectionProduct.count({
            where: { collectionId: collection.id },
        });

        res.status(200).json({
            collection: {
                ...collection,
                productCount,
                products: collection.products.map(cp => cp.product),
            },
        });
    } catch (error) {
        console.error('Lỗi khi lấy collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật collection (Admin)
 * @route   PUT /api/collections/:id
 * @access  Admin
 */
export const updateCollection = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            title,
            handle,
            description,
            imageUrl,
            imageAlt,
            isVisible,
            isFeatured,
            position,
            seoTitle,
            seoDescription,
        } = req.body;

        const existingCollection = await prisma.collection.findUnique({
            where: { id },
        });

        if (!existingCollection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        if (handle && handle !== existingCollection.handle) {
            const duplicateHandle = await prisma.collection.findUnique({
                where: { handle },
            });

            if (duplicateHandle) {
                return res.status(409).json({ message: 'Handle đã tồn tại' });
            }
        }

        const collection = await prisma.collection.update({
            where: { id },
            data: {
                title: title || undefined,
                handle: handle || undefined,
                description: description !== undefined ? description : undefined,
                imageUrl: imageUrl !== undefined ? imageUrl : undefined,
                imageAlt: imageAlt !== undefined ? imageAlt : undefined,
                isVisible: isVisible !== undefined ? isVisible : undefined,
                isFeatured: isFeatured !== undefined ? isFeatured : undefined,
                position: position !== undefined ? position : undefined,
                seoTitle: seoTitle !== undefined ? seoTitle : undefined,
                seoDescription: seoDescription !== undefined ? seoDescription : undefined,
                path: handle ? `/shop/${handle}` : undefined,
            },
        });

        res.status(200).json({
            message: 'Collection updated successfully',
            collection,
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Xóa collection (Admin)
 * @route   DELETE /api/collections/:id
 * @access  Admin
 */
export const deleteCollection = async (req, res) => {
    try {
        const { id } = req.params;

        const collection = await prisma.collection.findUnique({
            where: { id },
        });

        if (!collection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        await prisma.collectionProduct.deleteMany({
            where: { collectionId: id },
        });

        await prisma.collection.delete({
            where: { id },
        });

        res.status(200).json({
            message: 'Collection deleted successfully',
        });
    } catch (error) {
        console.error('Lỗi khi xóa collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
