import prisma from '../config/db.js';

// GET PUBLISHED PAGES - GET /api/pages
export const getPublishedPages = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = { status: 'PUBLISHED' };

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
        console.error('Error fetching published pages:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET PAGE BY HANDLE - GET /api/pages/:handle
export const getPageByHandle = async (req, res) => {
    try {
        const { handle } = req.params;

        const where = { handle };

        // Only published pages for non-admin users
        if (!(req.user?.role === 'ADMIN' || req.user?.role === 'STAFF')) {
            where.status = 'PUBLISHED';
        }

        const page = await prisma.page.findFirst({
            where,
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
