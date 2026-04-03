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
