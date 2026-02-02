import prisma from "../config/db.js";

// Helper function to build category tree
const buildCategoryTree = async (categories, parentId = null) => {
    const children = categories.filter(cat => cat.parentId === parentId);
    
    return await Promise.all(children.map(async (category) => {
        const childCategories = await buildCategoryTree(categories, category.id);
        const productCount = await prisma.product.count({
            where: { categoryId: category.id },
        });

        return {
            ...category,
            children: childCategories,
            productCount,
        };
    }));
};

// 1. Get All Categories (Tree Structure or Flat)
export const getAllCategories = async (req, res) => {
    try {
        const includeHidden = req.query.includeHidden === 'true' && 
                            (req.user?.role === 'ADMIN' || req.user?.role === 'STAFF');
        const parentId = req.query.parentId || null;
        const level = req.query.level ? parseInt(req.query.level) : undefined;
        const flat = req.query.flat === 'true'; // New parameter for flat list

        const where = {
            isVisible: includeHidden ? undefined : true,
        };

        if (level !== undefined) {
            where.level = level;
        }

        const categories = await prisma.category.findMany({
            where,
            orderBy: [
                { level: 'asc' },
                { position: 'asc' },
            ],
        });

        // Return flat list for admin forms
        if (flat) {
            const flatCategories = await Promise.all(categories.map(async (category) => {
                const productCount = await prisma.product.count({
                    where: { categoryId: category.id },
                });
                return {
                    ...category,
                    productCount,
                };
            }));
            return res.status(200).json({ data: flatCategories });
        }

        // Build tree structure for display
        const categoryTree = await buildCategoryTree(categories, parentId);

        res.status(200).json({ data: categoryTree });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách categories:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 2. Get Single Category by ID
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

        // Build breadcrumbs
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

        // Count products in this category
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

// 3. Get Single Category by Slug
export const getCategoryBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        const category = await prisma.category.findUnique({
            where: { slug },
            include: {
                parent: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
                children: {
                    where: { isVisible: true },
                    orderBy: { position: 'asc' },
                },
            },
        });

        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        // Build breadcrumbs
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

        // Count products in this category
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

// 3. Get Category Products
export const getCategoryProducts = async (req, res) => {
    try {
        const { slug } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const skip = (page - 1) * limit;
        const sort = req.query.sort || 'CREATED_DESC';
        const includeChildren = req.query.includeChildren === 'true';

        // Find category
        const category = await prisma.category.findUnique({
            where: { slug },
            include: {
                children: includeChildren ? true : false,
            },
        });

        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        // Build category IDs to search
        const categoryIds = [category.id];
        if (includeChildren && category.children) {
            categoryIds.push(...category.children.map(c => c.id));
        }

        const where = {
            categoryId: { in: categoryIds },
            status: 'ACTIVE',
            availableForSale: true,
        };

        const sortMap = {
            'PRICE_ASC': { variants: { _count: 'asc' } },
            'PRICE_DESC': { variants: { _count: 'desc' } },
            'CREATED_DESC': { createdAt: 'desc' },
            'TITLE_ASC': { title: 'asc' },
        };

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                skip,
                take: limit,
                orderBy: sortMap[sort] || { createdAt: 'desc' },
                include: {
                    images: {
                        take: 1,
                        orderBy: { position: 'asc' },
                    },
                    variants: {
                        take: 1,
                        orderBy: { position: 'asc' },
                    },
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },
                },
            }),
            prisma.product.count({ where }),
        ]);

        res.status(200).json({
            category: {
                id: category.id,
                name: category.name,
                slug: category.slug,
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
        console.error('Lỗi khi lấy products của category:', error);
        res.status(500).json({
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// 4. Create Category (Admin/Staff)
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

        // Generate slug from name if not provided
        const categorySlug = slug || name.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        // Check if slug exists
        const existingCategory = await prisma.category.findUnique({
            where: { slug: categorySlug },
        });

        if (existingCategory) {
            return res.status(409).json({
                message: 'Slug đã tồn tại',
            });
        }

        // Calculate level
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

// 5. Update Category (Admin/Staff)
export const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };

        // If changing parent, recalculate level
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

// 6. Delete Category (Admin)
export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const moveProductsTo = req.query.moveProductsTo;

        // Check if category has children
        const childrenCount = await prisma.category.count({
            where: { parentId: id },
        });

        if (childrenCount > 0) {
            return res.status(400).json({
                message: 'Không thể xóa category có children. Vui lòng xóa children trước.',
            });
        }

        // Move or delete products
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

        // Delete category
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

// 7. Reorder Categories (Admin/Staff)
export const reorderCategories = async (req, res) => {
    try {
        const { categories } = req.body;

        if (!Array.isArray(categories)) {
            return res.status(400).json({
                message: 'categories phải là mảng',
            });
        }

        // Update positions in transaction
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
