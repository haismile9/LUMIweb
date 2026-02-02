import prisma from "../config/db.js";
import productService from "../services/productService.js";

// Helper function to build sort object
const buildSortObject = (sortParam) => {
    const sortMap = {
        'PRICE_ASC': { variants: { _count: 'asc' } },
        'PRICE_DESC': { variants: { _count: 'desc' } },
        'CREATED_DESC': { createdAt: 'desc' },
        'CREATED_ASC': { createdAt: 'asc' },
        'TITLE_ASC': { title: 'asc' },
        'TITLE_DESC': { title: 'desc' },
        'UPDATED_DESC': { updatedAt: 'desc' },
    };
    return sortMap[sortParam] || { createdAt: 'desc' };
};

// 1. Get All Products (with filters, search, pagination)
export const getAllProducts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const skip = (page - 1) * limit;
        
        const sort = req.query.sort || 'CREATED_DESC';
        const search = req.query.q;
        const categoryId = req.query.categoryId;
        const minPrice = parseFloat(req.query.minPrice);
        const maxPrice = parseFloat(req.query.maxPrice);
        const tags = req.query.tags ? req.query.tags.split(',') : undefined;
        const isFeatured = req.query.isFeatured === 'true' ? true : undefined;
        const statusParam = req.query.status;

        // Build where clause
        const where = {};
        
        // Status filter: Admin can filter by any status, customers only see ACTIVE
        if (req.user?.role === 'ADMIN' || req.user?.role === 'STAFF') {
            // Admin: use status from query param if provided, otherwise show all statuses
            if (statusParam) {
                where.status = statusParam;
            }
            // If no status param, show all (no filter)
        } else {
            // Customers: always filter to ACTIVE only
            where.status = 'ACTIVE';
        }

        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { productType: { contains: search, mode: 'insensitive' } },
            ];
        }

        if (categoryId) where.categoryId = categoryId;
        if (isFeatured !== undefined) where.isFeatured = isFeatured;
        if (tags) where.tags = { hasSome: tags };

        // Price filter (via variants)
        if (minPrice || maxPrice) {
            where.variants = {
                some: {
                    price: {
                        gte: minPrice || 0,
                        lte: maxPrice || 999999,
                    },
                },
            };
        }

        // Fetch products and count in parallel
        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                skip,
                take: limit,
                orderBy: buildSortObject(sort),
                include: {
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },
                    images: {
                        orderBy: { position: 'asc' },
                        take: 5,
                    },
                    variants: {
                        take: 10,
                        select: {
                            id: true,
                            title: true,
                            price: true,
                            compareAtPrice: true,
                            availableForSale: true,
                            inventoryQuantity: true,
                            inventoryPolicy: true,
                            selectedOptions: true,
                        },
                    },
                    options: {
                        orderBy: { position: 'asc' },
                        include: {
                            values: {
                                orderBy: { position: 'asc' },
                            },
                        },
                    },
                },
            }),
            prisma.product.count({ where }),
        ]);

        // Get counts for admin users (for tabs)
        let counts = null;
        if (req.user?.role === 'ADMIN' || req.user?.role === 'STAFF') {
            const [active, draft, archived] = await Promise.all([
                prisma.product.count({ where: { status: 'ACTIVE' } }),
                prisma.product.count({ where: { status: 'DRAFT' } }),
                prisma.product.count({ where: { status: 'ARCHIVED' } }),
            ]);
            counts = { active, draft, archived };
        }

        // Transform response using service
        const transformedProducts = productService.transformProducts(products);

        res.status(200).json({
            data: transformedProducts,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                hasNext: page < Math.ceil(total / limit),
                hasPrev: page > 1,
            },
            ...(counts && { counts }),
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 2. Get Product by Handle
export const getProductByHandle = async (req, res) => {
    try {
        const { handle } = req.params;

        const product = await prisma.product.findUnique({
            where: { handle },
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
                images: {
                    orderBy: { position: 'asc' },
                },
                variants: {
                    orderBy: { position: 'asc' },
                    select: {
                        id: true,
                        title: true,
                        sku: true,
                        barcode: true,
                        price: true,
                        compareAtPrice: true,
                        costPrice: true,
                        availableForSale: true,
                        inventoryQuantity: true,
                        inventoryPolicy: true,
                        weight: true,
                        weightUnit: true,
                        selectedOptions: true,
                        position: true,
                        createdAt: true,
                        updatedAt: true,
                        images: {
                            orderBy: { position: 'asc' },
                        },
                    },
                },
                options: {
                    orderBy: { position: 'asc' },
                    include: {
                        values: {
                            orderBy: { position: 'asc' },
                        },
                    },
                },
                reviews: {
                    where: { status: 'APPROVED' },
                    select: {
                        rating: true,
                    },
                },
            },
        });

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Transform product using service
        const transformedProduct = productService.transformProduct(product, true);

        res.status(200).json(transformedProduct);
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 3. Get Product by ID
export const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await prisma.product.findUnique({
            where: { id },
            include: {
                category: true,
                images: { orderBy: { position: 'asc' } },
                variants: {
                    orderBy: { position: 'asc' },
                    select: {
                        id: true,
                        title: true,
                        sku: true,
                        price: true,
                        compareAtPrice: true,
                        availableForSale: true,
                        inventoryQuantity: true,
                        inventoryPolicy: true,
                        selectedOptions: true,
                        position: true,
                    },
                },
                options: {
                    orderBy: { position: 'asc' },
                    include: { values: { orderBy: { position: 'asc' } } },
                },
            },
        });

        if (!product) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
        }

        res.status(200).json(product);
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 4. Get Featured Products
export const getFeaturedProducts = async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 10, 20);

        const products = await prisma.product.findMany({
            where: {
                isFeatured: true,
                status: 'ACTIVE',
                availableForSale: true,
            },
            take: limit,
            orderBy: { featuredOrder: 'asc' },
            include: {
                images: { take: 1, orderBy: { position: 'asc' } },
                variants: {
                    take: 1,
                    orderBy: { position: 'asc' },
                    select: {
                        id: true,
                        price: true,
                        availableForSale: true,
                        inventoryQuantity: true,
                        inventoryPolicy: true,
                    },
                },
                category: { select: { id: true, name: true, slug: true } },
            },
        });

        res.status(200).json({
            data: products,
            total: products.length,
        });
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm nổi bật:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 5. Create Product (Admin/Staff)
export const createProduct = async (req, res) => {
    try {
        const {
            title,
            handle,
            description,
            descriptionHtml,
            productType,
            vendor,
            tags,
            categoryId,
            status,
            isFeatured,
            seoTitle,
            seoDescription,
            options,
            variants,
        } = req.body;

        // Validation
        if (!title || !description) {
            return res.status(400).json({
                message: 'Title và description là bắt buộc',
            });
        }

        // Generate handle from title if not provided
        const productHandle = handle || title.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        // Check if handle already exists
        const existingProduct = await prisma.product.findUnique({
            where: { handle: productHandle },
        });

        if (existingProduct) {
            return res.status(409).json({
                message: 'Handle đã tồn tại',
            });
        }

        // Parse variants if string (from FormData)
        let parsedVariants = variants;
        if (typeof variants === 'string') {
            try {
                parsedVariants = JSON.parse(variants);
            } catch (err) {
                return res.status(400).json({
                    message: 'Invalid variants format',
                });
            }
        }

        // Parse options if string
        let parsedOptions = options;
        if (typeof options === 'string') {
            try {
                parsedOptions = JSON.parse(options);
            } catch (err) {
                return res.status(400).json({
                    message: 'Invalid options format',
                });
            }
        }

        // Prepare product data
        const productData = {
            title,
            handle: productHandle,
            description,
            descriptionHtml: descriptionHtml || description,
            productType: productType || null,
            vendor: vendor || null,
            tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : [],
            categoryId: categoryId || null,
            status: status || 'DRAFT',
            isFeatured: isFeatured === 'true' || isFeatured === true,
            availableForSale: req.body.availableForSale === 'true' || req.body.availableForSale === true,
            seoTitle: seoTitle || title,
            seoDescription: seoDescription || description,
            currencyCode: 'VND',
            options: parsedOptions ? {
                create: parsedOptions.map((opt, idx) => ({
                    name: opt.name,
                    position: opt.position !== undefined ? opt.position : idx,
                    values: {
                        create: opt.values.map((val, valIdx) => ({
                            name: typeof val === 'string' ? val : val.name,
                            position: typeof val === 'object' && val.position !== undefined ? val.position : valIdx,
                        })),
                    },
                })),
            } : undefined,
            variants: parsedVariants ? {
                create: parsedVariants.map((variant, idx) => ({
                    title: variant.title,
                    sku: variant.sku || null,
                    price: parseFloat(variant.price) || 0,
                    compareAtPrice: variant.compareAtPrice ? parseFloat(variant.compareAtPrice) : null,
                    inventoryQuantity: parseInt(variant.inventoryQuantity) || 0,
                    availableForSale: variant.availableForSale !== false,
                    selectedOptions: variant.selectedOptions || [],
                    position: idx,
                })),
            } : undefined,
        };

        // Use productService to create product with image upload
        const product = await productService.createProduct(productData, req.files);

        res.status(201).json({
            message: 'Product created successfully',
            product,
        });
    } catch (error) {
        console.error('Lỗi khi tạo sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 6. Update Product (Admin/Staff)
export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };

        // Extract and parse complex fields
        let variants = updateData.variants;
        let existingImages = updateData.existingImages;
        
        // Remove relations from updateData
        delete updateData.options;
        delete updateData.variants;
        delete updateData.images;
        delete updateData.existingImages;

        // Parse variants if string (from FormData)
        if (typeof variants === 'string') {
            try {
                variants = JSON.parse(variants);
            } catch (err) {
                console.error('Error parsing variants:', err);
                variants = null;
            }
        }

        // Parse existingImages if string
        if (typeof existingImages === 'string') {
            try {
                existingImages = JSON.parse(existingImages);
            } catch (err) {
                console.error('Error parsing existingImages:', err);
                existingImages = [];
            }
        }

        // Convert boolean strings to actual booleans
        if (updateData.availableForSale === 'true' || updateData.availableForSale === 'false') {
            updateData.availableForSale = updateData.availableForSale === 'true';
        }
        if (updateData.isFeatured === 'true' || updateData.isFeatured === 'false') {
            updateData.isFeatured = updateData.isFeatured === 'true';
        }

        // Convert tags string to array if needed
        if (typeof updateData.tags === 'string' && updateData.tags) {
            updateData.tags = updateData.tags.split(',').map(t => t.trim()).filter(t => t);
        }

        // Use productService to update product with image handling
        const product = await productService.updateProduct(
            id, 
            updateData, 
            req.files, 
            existingImages || []
        );

        // Update variants if provided
        if (variants && Array.isArray(variants)) {
            await productService.updateVariants(id, variants);
        }

        // Fetch updated product with all relations
        const updatedProduct = await prisma.product.findUnique({
            where: { id },
            include: {
                category: true,
                images: { orderBy: { position: 'asc' } },
                variants: { orderBy: { position: 'asc' } },
                options: { include: { values: true } },
            },
        });

        res.status(200).json({
            message: 'Product updated successfully',
            product: updatedProduct,
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 7. Delete Product (Admin) - Soft delete by default
export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const permanent = req.query.permanent === 'true';

        if (permanent) {
            // Hard delete with S3 image cleanup
            await productService.deleteProduct(id);
            res.status(200).json({ message: 'Product deleted permanently' });
        } else {
            // Soft delete (archive)
            await prisma.product.update({
                where: { id },
                data: { status: 'ARCHIVED' },
            });
            res.status(200).json({ message: 'Product archived successfully' });
        }
    } catch (error) {
        console.error('Lỗi khi xóa sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 8. Restore Product (Admin) - Restore archived product
export const restoreProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await prisma.product.update({
            where: { id },
            data: { status: 'ACTIVE' },
        });

        res.status(200).json({ 
            message: 'Product restored successfully',
            data: product
        });
    } catch (error) {
        console.error('Lỗi khi khôi phục sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 9. Get Product Variants
export const getProductVariants = async (req, res) => {
    try {
        const { id } = req.params;

        const variants = await prisma.productVariant.findMany({
            where: { productId: id },
            orderBy: { position: 'asc' },
            include: {
                images: true,
            },
        });

        res.status(200).json({ data: variants });
    } catch (error) {
        console.error('Lỗi khi lấy variants:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 9. Check Variant Availability
export const checkVariantAvailability = async (req, res) => {
    try {
        const { variantIds } = req.body;

        if (!Array.isArray(variantIds)) {
            return res.status(400).json({
                message: 'variantIds phải là mảng',
            });
        }

        const variants = await prisma.productVariant.findMany({
            where: {
                id: { in: variantIds },
            },
            select: {
                id: true,
                availableForSale: true,
                inventoryQuantity: true,
            },
        });

        const result = variantIds.map(id => {
            const variant = variants.find(v => v.id === id);
            return {
                variantId: id,
                availableForSale: variant?.availableForSale || false,
                inventoryQuantity: variant?.inventoryQuantity || 0,
            };
        });

        res.status(200).json({ data: result });
    } catch (error) {
        console.error('Lỗi khi kiểm tra availability:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 10. Search Products
export const searchProducts = async (req, res) => {
    try {
        const { q } = req.query;
        
        if (!q) {
            return res.status(400).json({
                message: 'Search query (q) là bắt buộc',
            });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const skip = (page - 1) * limit;

        const where = {
            status: 'ACTIVE',
            OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { productType: { contains: q, mode: 'insensitive' } },
                { tags: { has: q.toLowerCase() } },
            ],
        };

        if (req.query.categoryId) {
            where.categoryId = req.query.categoryId;
        }

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                skip,
                take: limit,
                include: {
                    category: { select: { id: true, name: true, slug: true } },
                    images: { take: 1, orderBy: { position: 'asc' } },
                    variants: {
                        take: 1,
                        orderBy: { position: 'asc' },
                        select: {
                            id: true,
                            price: true,
                            availableForSale: true,
                            inventoryQuantity: true,
                            inventoryPolicy: true,
                        },
                    },
                },
            }),
            prisma.product.count({ where }),
        ]);

        res.status(200).json({
            query: q,
            data: products,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error('Lỗi khi tìm kiếm sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};