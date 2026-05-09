import prisma from '../../config/db.js';
import productService from '../../services/productService.js';

/**
 * @desc    Lấy chi tiết sản phẩm theo ID (Admin)
 * @route   GET /api/products/id/:id
 * @access  Admin
 */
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

/**
 * @desc    Tạo sản phẩm mới (Admin)
 * @route   POST /api/products
 * @access  Admin
 */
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

        if (!title || !description) {
            return res.status(400).json({
                message: 'Title và description là bắt buộc',
            });
        }

        const productHandle = handle || title.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        const existingProduct = await prisma.product.findUnique({
            where: { handle: productHandle },
        });

        if (existingProduct) {
            return res.status(409).json({
                message: 'Handle đã tồn tại',
            });
        }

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

/**
 * @desc    Cập nhật sản phẩm (Admin)
 * @route   PUT /api/products/:id
 * @access  Admin
 */
export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };

        let variants = updateData.variants;
        let existingImages = updateData.existingImages;

        delete updateData.options;
        delete updateData.variants;
        delete updateData.images;
        delete updateData.existingImages;

        if (typeof variants === 'string') {
            try {
                variants = JSON.parse(variants);
            } catch (err) {
                console.error('Error parsing variants:', err);
                variants = null;
            }
        }

        if (typeof existingImages === 'string') {
            try {
                existingImages = JSON.parse(existingImages);
            } catch (err) {
                console.error('Error parsing existingImages:', err);
                existingImages = [];
            }
        }

        if (updateData.availableForSale === 'true' || updateData.availableForSale === 'false') {
            updateData.availableForSale = updateData.availableForSale === 'true';
        }
        if (updateData.isFeatured === 'true' || updateData.isFeatured === 'false') {
            updateData.isFeatured = updateData.isFeatured === 'true';
        }

        if (typeof updateData.tags === 'string' && updateData.tags) {
            updateData.tags = updateData.tags.split(',').map(t => t.trim()).filter(t => t);
        }

        await productService.updateProduct(
            id,
            updateData,
            req.files,
            existingImages || []
        );

        if (variants && Array.isArray(variants)) {
            await productService.updateVariants(id, variants);
        }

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

/**
 * @desc    Xóa sản phẩm (Admin)
 * @route   DELETE /api/products/:id
 * @access  Admin
 */
export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const permanent = req.query.permanent === 'true';

        if (permanent) {
            await productService.deleteProduct(id);
            res.status(200).json({ message: 'Product deleted permanently' });
        } else {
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

/**
 * @desc    Khôi phục sản phẩm đã lưu trữ (Admin)
 * @route   PUT /api/products/:id/restore
 * @access  Admin
 */
export const restoreProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await prisma.product.update({
            where: { id },
            data: { status: 'ACTIVE' },
        });

        res.status(200).json({
            message: 'Product restored successfully',
            data: product,
        });
    } catch (error) {
        console.error('Lỗi khi khôi phục sản phẩm:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
/**
 * @desc    Cập nhật hàng loạt biến thể của sản phẩm (Admin)
 * @route   PUT /api/products/:productId/variants
 * @access  Admin
 */
export const bulkUpdateVariants = async (req, res) => {
    try {
        const { productId } = req.params;
        const { variants } = req.body;

        if (!variants || !Array.isArray(variants)) {
            return res.status(400).json({ message: 'Biến thể phải là một mảng' });
        }

        await productService.updateVariants(productId, variants);

        const updatedProduct = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                variants: { orderBy: { position: 'asc' } },
            },
        });

        res.status(200).json({
            message: 'Cập nhật biến thể thành công',
            data: updatedProduct.variants,
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật biến thể:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
