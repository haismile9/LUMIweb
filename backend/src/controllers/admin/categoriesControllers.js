import prisma from '../../config/db.js';

/**
 * @desc    Lấy chi tiết category theo ID (Admin)
 * @route   GET /api/categories/id/:id
 * @access  Admin
 */
export const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await prisma.category.findUnique({
            where: { id },
            include: {
                parent: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
                children: {
                    orderBy: { position: 'asc' },
                },
            },
        });

        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        const breadcrumbs = [];
        let currentCategory = category;

        while (currentCategory) {
            breadcrumbs.unshift({
                id: currentCategory.id,
                name: currentCategory.name,
                slug: currentCategory.slug,
            });

            if (currentCategory.parentId) {
                currentCategory = await prisma.category.findUnique({
                    where: { id: currentCategory.parentId },
                });
            } else {
                currentCategory = null;
            }
        }

        const productCount = await prisma.product.count({
            where: { categoryId: category.id },
        });

        res.status(200).json({
            ...category,
            breadcrumbs,
            productCount,
            seo: {
                title: category.seoTitle || category.name,
                description: category.seoDescription || category.description,
            },
        });
    } catch (error) {
        console.error('Lỗi khi lấy category:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Tạo category mới (Admin)
 * @route   POST /api/categories
 * @access  Admin
 */
export const createCategory = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            parentId,
            imageUrl,
            imageAlt,
            position,
            isVisible,
            seoTitle,
            seoDescription,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                message: 'Name là bắt buộc',
            });
        }

        const categorySlug = slug || name.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        const existingCategory = await prisma.category.findUnique({
            where: { slug: categorySlug },
        });

        if (existingCategory) {
            return res.status(409).json({
                message: 'Slug đã tồn tại',
            });
        }

        let level = 0;
        if (parentId) {
            const parent = await prisma.category.findUnique({
                where: { id: parentId },
            });
            if (parent) {
                level = parent.level + 1;
            }
        }

        const category = await prisma.category.create({
            data: {
                name,
                slug: categorySlug,
                description: description || null,
                parentId: parentId || null,
                level,
                imageUrl: imageUrl || null,
                imageAlt: imageAlt || null,
                position: position || 0,
                isVisible: isVisible !== false,
                seoTitle: seoTitle || name,
                seoDescription: seoDescription || description,
            },
        });

        res.status(201).json({
            message: 'Category created successfully',
            category,
        });
    } catch (error) {
        console.error('Lỗi khi tạo category:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật category (Admin)
 * @route   PUT /api/categories/:id
 * @access  Admin
 */
export const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };

        if (updateData.parentId !== undefined) {
            if (updateData.parentId) {
                const parent = await prisma.category.findUnique({
                    where: { id: updateData.parentId },
                });
                if (parent) {
                    updateData.level = parent.level + 1;
                }
            } else {
                updateData.level = 0;
            }
        }

        const category = await prisma.category.update({
            where: { id },
            data: updateData,
        });

        res.status(200).json({
            message: 'Category updated successfully',
            category,
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật category:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Xóa category (Admin)
 * @route   DELETE /api/categories/:id
 * @access  Admin
 */
export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const moveProductsTo = req.query.moveProductsTo;

        const childrenCount = await prisma.category.count({
            where: { parentId: id },
        });

        if (childrenCount > 0) {
            return res.status(400).json({
                message: 'Không thể xóa category có children. Vui lòng xóa children trước.',
            });
        }

        if (moveProductsTo) {
            await prisma.product.updateMany({
                where: { categoryId: id },
                data: { categoryId: moveProductsTo },
            });
        } else {
            await prisma.product.updateMany({
                where: { categoryId: id },
                data: { categoryId: null },
            });
        }

        await prisma.category.delete({
            where: { id },
        });

        res.status(200).json({
            message: 'Category deleted successfully',
        });
    } catch (error) {
        console.error('Lỗi khi xóa category:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Sắp xếp lại categories (Admin)
 * @route   PUT /api/categories/reorder
 * @access  Admin
 */
export const reorderCategories = async (req, res) => {
    try {
        const { categories } = req.body;

        if (!Array.isArray(categories)) {
            return res.status(400).json({
                message: 'categories phải là mảng',
            });
        }

        await prisma.$transaction(
            categories.map(cat =>
                prisma.category.update({
                    where: { id: cat.id },
                    data: { position: cat.position },
                })
            )
        );

        res.status(200).json({
            message: 'Categories reordered successfully',
        });
    } catch (error) {
        console.error('Lỗi khi reorder categories:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
