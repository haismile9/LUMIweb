import prisma from '../config/db.js';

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
