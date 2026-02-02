import prisma from "../config/db.js";

// 1. Get All Collections
export const getAllCollections = async (req, res) => {
    try {
        const isFeatured = req.query.isFeatured === 'true' ? true : undefined;
        const isVisible = req.query.isVisible === 'true' ? true : undefined;

        const where = {
            isVisible: isVisible !== undefined ? isVisible : true,
            isFeatured,
        };

        const collections = await prisma.collection.findMany({
            where,
            orderBy: [
                { isFeatured: 'desc' },
                { position: 'asc' },
            ],
        });

        // Get product count for each collection
        const collectionsWithCount = await Promise.all(
            collections.map(async (collection) => {
                const productCount = await prisma.collectionProduct.count({
                    where: { collectionId: collection.id },
                });

                return {
                    ...collection,
                    path: `/shop/${collection.handle}`,
                    seo: {
                        title: collection.seoTitle || collection.title,
                        description: collection.seoDescription || collection.description,
                    },
                    productCount,
                };
            })
        );

        res.status(200).json({ data: collectionsWithCount });
    } catch (error) {
        console.error('Lỗi khi lấy collections:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 2. Get Single Collection
export const getCollectionByHandle = async (req, res) => {
    try {
        const { handle } = req.params;

        const collection = await prisma.collection.findUnique({
            where: { handle },
        });

        if (!collection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        // Count products
        const productCount = await prisma.collectionProduct.count({
            where: { collectionId: collection.id },
        });

        res.status(200).json({
            ...collection,
            path: `/shop/${collection.handle}`,
            seo: {
                title: collection.seoTitle || collection.title,
                description: collection.seoDescription || collection.description,
            },
            productCount,
        });
    } catch (error) {
        console.error('Lỗi khi lấy collection:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 3. Get Collection Products
export const getCollectionProducts = async (req, res) => {
    try {
        const { handle } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const skip = (page - 1) * limit;
        const sort = req.query.sort || 'COLLECTION_DEFAULT';

        // Find collection
        const collection = await prisma.collection.findUnique({
            where: { handle },
        });

        if (!collection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        // Get collection products with proper sorting
        const sortMap = {
            'COLLECTION_DEFAULT': { position: 'asc' },
            'PRICE_ASC': { product: { variants: { _count: 'asc' } } },
            'PRICE_DESC': { product: { variants: { _count: 'desc' } } },
            'TITLE_ASC': { product: { title: 'asc' } },
            'CREATED': { addedAt: 'desc' },
        };

        const [collectionProducts, total] = await Promise.all([
            prisma.collectionProduct.findMany({
                where: { 
                    collectionId: collection.id,
                },
                skip,
                take: limit,
                orderBy: sortMap[sort] || { position: 'asc' },
                include: {
                    product: {
                        include: {
                            images: {
                                take: 1,
                                orderBy: { position: 'asc' },
                            },
                            variants: {
                                take: 10,
                                orderBy: { position: 'asc' },
                            },
                            options: {
                                orderBy: { position: 'asc' },
                                include: {
                                    values: {
                                        orderBy: { position: 'asc' },
                                    },
                                },
                            },
                            category: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                },
                            },
                        },
                    },
                },
            }),
            prisma.collectionProduct.count({
                where: { collectionId: collection.id },
            }),
        ]);

        // Filter products - only active and available
        const products = collectionProducts
            .filter(cp => cp.product !== null && cp.product.status === 'ACTIVE' && cp.product.availableForSale === true)
            .map(cp => {
                const product = cp.product;
                const featuredImage = product.images[0] || null;
                const minVariantPrice = product.variants.length > 0
                    ? Math.min(...product.variants.map(v => parseFloat(v.price)))
                    : 0;
                const maxVariantPrice = product.variants.length > 0
                    ? Math.max(...product.variants.map(v => parseFloat(v.price)))
                    : 0;

                return {
                    ...product,
                    featuredImage: featuredImage ? {
                        url: featuredImage.url,
                        altText: featuredImage.altText,
                        width: featuredImage.width,
                        height: featuredImage.height,
                        thumbhash: featuredImage.thumbhash,
                    } : null,
                    priceRange: {
                        minVariantPrice: {
                            amount: minVariantPrice.toString(),
                            currencyCode: product.currencyCode,
                        },
                        maxVariantPrice: {
                            amount: maxVariantPrice.toString(),
                            currencyCode: product.currencyCode,
                        },
                    },
                    seo: {
                        title: product.seoTitle || product.title,
                        description: product.seoDescription || product.description,
                    },
                };
            });

        res.status(200).json({
            collection: {
                id: collection.id,
                title: collection.title,
                handle: collection.handle,
            },
            data: products,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                hasNext: page < Math.ceil(total / limit),
                hasPrev: page > 1,
            },
        });
    } catch (error) {
        console.error('Lỗi khi lấy collection products:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 4. Create Collection (Admin/Staff)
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

        // Generate handle from title if not provided
        const collectionHandle = handle || title.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        // Check if handle exists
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

// 5. Add Products to Collection (Admin/Staff)
export const addProductsToCollection = async (req, res) => {
    try {
        const { id } = req.params;
        const { productIds } = req.body;

        if (!Array.isArray(productIds) || productIds.length === 0) {
            return res.status(400).json({
                message: 'productIds phải là mảng không rỗng',
            });
        }

        // Get current max position
        const maxPosition = await prisma.collectionProduct.findFirst({
            where: { collectionId: id },
            orderBy: { position: 'desc' },
            select: { position: true },
        });

        let currentPosition = maxPosition?.position || 0;

        // Add products to collection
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

// 6. Remove Products from Collection (Admin/Staff)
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

// 7. Get Collection By ID (Admin)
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

// 8. Update Collection (Admin/Staff)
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

        // Check if collection exists
        const existingCollection = await prisma.collection.findUnique({
            where: { id },
        });

        if (!existingCollection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        // If handle is changing, check for duplicates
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

// 9. Delete Collection (Admin)
export const deleteCollection = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if collection exists
        const collection = await prisma.collection.findUnique({
            where: { id },
        });

        if (!collection) {
            return res.status(404).json({ message: 'Collection not found' });
        }

        // Delete collection products first
        await prisma.collectionProduct.deleteMany({
            where: { collectionId: id },
        });

        // Delete collection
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
