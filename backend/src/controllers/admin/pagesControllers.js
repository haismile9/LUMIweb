import prisma from '../../config/db.js';

/**
 * @desc    Lấy tất cả pages (Admin)
 * @route   GET /api/pages
 * @access  Admin
 */
export const getAllPages = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            status,
            search,
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = {};

        if (status) {
            where.status = status;
        }

        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { body: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [pages, total] = await Promise.all([
            prisma.page.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    title: true,
                    handle: true,
                    bodySummary: true,
                    status: true,
                    seoTitle: true,
                    seoDescription: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            prisma.page.count({ where }),
        ]);

        res.status(200).json({
            data: pages,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (error) {
        console.error('Error fetching pages:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Lấy page theo ID (Admin)
 * @route   GET /api/pages/id/:id
 * @access  Admin
 */
export const getPageById = async (req, res) => {
    try {
        const { id } = req.params;

        const page = await prisma.page.findUnique({
            where: { id },
        });

        if (!page) {
            return res.status(404).json({ message: 'Page not found' });
        }

        res.status(200).json(page);
    } catch (error) {
        console.error('Error fetching page:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Tạo page mới (Admin)
 * @route   POST /api/pages
 * @access  Admin
 */
export const createPage = async (req, res) => {
    try {
        const {
            title,
            handle,
            body,
            bodySummary,
            seoTitle,
            seoDescription,
            status = 'DRAFT',
        } = req.body;

        if (!title || !handle || !body) {
            return res.status(400).json({
                message: 'Title, handle, and body are required',
            });
        }

        const existingPage = await prisma.page.findUnique({
            where: { handle },
        });

        if (existingPage) {
            return res.status(409).json({
                message: `Page with handle "${handle}" already exists`,
            });
        }

        const validStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const page = await prisma.page.create({
            data: {
                title,
                handle,
                body,
                bodySummary,
                seoTitle,
                seoDescription,
                status,
            },
        });

        res.status(201).json({
            message: 'Page created successfully',
            data: page,
        });
    } catch (error) {
        console.error('Error creating page:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật page (Admin)
 * @route   PUT /api/pages/:id
 * @access  Admin
 */
export const updatePage = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            title,
            handle,
            body,
            bodySummary,
            seoTitle,
            seoDescription,
            status,
        } = req.body;

        const existingPage = await prisma.page.findUnique({
            where: { id },
        });

        if (!existingPage) {
            return res.status(404).json({ message: 'Page not found' });
        }

        if (handle && handle !== existingPage.handle) {
            const duplicatePage = await prisma.page.findUnique({
                where: { handle },
            });

            if (duplicatePage) {
                return res.status(409).json({
                    message: `Page with handle "${handle}" already exists`,
                });
            }
        }

        if (status) {
            const validStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ message: 'Invalid status' });
            }
        }

        const updateData = {};
        if (title !== undefined) updateData.title = title;
        if (handle !== undefined) updateData.handle = handle;
        if (body !== undefined) updateData.body = body;
        if (bodySummary !== undefined) updateData.bodySummary = bodySummary;
        if (seoTitle !== undefined) updateData.seoTitle = seoTitle;
        if (seoDescription !== undefined) updateData.seoDescription = seoDescription;
        if (status !== undefined) updateData.status = status;

        const page = await prisma.page.update({
            where: { id },
            data: updateData,
        });

        res.status(200).json({
            message: 'Page updated successfully',
            data: page,
        });
    } catch (error) {
        console.error('Error updating page:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Xóa page (Admin)
 * @route   DELETE /api/pages/:id
 * @access  Admin
 */
export const deletePage = async (req, res) => {
    try {
        const { id } = req.params;

        const page = await prisma.page.findUnique({
            where: { id },
        });

        if (!page) {
            return res.status(404).json({ message: 'Page not found' });
        }

        await prisma.page.delete({
            where: { id },
        });

        res.status(200).json({
            message: 'Page deleted successfully',
        });
    } catch (error) {
        console.error('Error deleting page:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Publish page (Admin)
 * @route   PATCH /api/pages/:id/publish
 * @access  Admin
 */
export const publishPage = async (req, res) => {
    try {
        const { id } = req.params;

        const page = await prisma.page.findUnique({
            where: { id },
        });

        if (!page) {
            return res.status(404).json({ message: 'Page not found' });
        }

        const updatedPage = await prisma.page.update({
            where: { id },
            data: { status: 'PUBLISHED' },
        });

        res.status(200).json({
            message: 'Page published successfully',
            data: updatedPage,
        });
    } catch (error) {
        console.error('Error publishing page:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Unpublish page (Admin)
 * @route   PATCH /api/pages/:id/unpublish
 * @access  Admin
 */
export const unpublishPage = async (req, res) => {
    try {
        const { id } = req.params;

        const page = await prisma.page.findUnique({
            where: { id },
        });

        if (!page) {
            return res.status(404).json({ message: 'Page not found' });
        }

        const updatedPage = await prisma.page.update({
            where: { id },
            data: { status: 'DRAFT' },
        });

        res.status(200).json({
            message: 'Page unpublished successfully',
            data: updatedPage,
        });
    } catch (error) {
        console.error('Error unpublishing page:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
