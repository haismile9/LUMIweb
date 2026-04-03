import prisma from '../../config/db.js';

/**
 * @desc    Lấy tất cả coupons (Admin)
 * @route   GET /api/coupons
 * @access  Admin
 */
export const getCoupons = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            search = '',
            isActive,
            type,
            sortBy = 'createdAt',
            sortOrder = 'desc',
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const where = {};

        if (search) {
            where.OR = [
                { code: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ];
        }

        if (isActive !== undefined) {
            where.isActive = isActive === 'true';
        }

        if (type) {
            where.type = type;
        }

        const [coupons, total] = await Promise.all([
            prisma.coupon.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: { [sortBy]: sortOrder },
                include: {
                    _count: {
                        select: { usages: true },
                    },
                },
            }),
            prisma.coupon.count({ where }),
        ]);

        const couponsWithStats = coupons.map((coupon) => ({
            ...coupon,
            usageCount: coupon._count.usages,
            _count: undefined,
        }));

        res.json({
            success: true,
            data: couponsWithStats,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit)),
            },
        });

    } catch (error) {
        console.error('Get coupons error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Lấy chi tiết coupon (Admin)
 * @route   GET /api/coupons/:id
 * @access  Admin
 */
export const getCouponById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID không hợp lệ',
            });
        }

        const coupon = await prisma.coupon.findUnique({
            where: { id },
            include: {
                usages: {
                    orderBy: { usedAt: 'desc' },
                    take: 50,
                },
                _count: {
                    select: { usages: true },
                },
            },
        });

        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy coupon',
            });
        }

        res.json({
            success: true,
            data: {
                ...coupon,
                usageCount: coupon._count.usages,
            },
        });
    } catch (error) {
        console.error('Get coupon by id error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Tạo coupon mới (Admin)
 * @route   POST /api/coupons
 * @access  Admin
 */
export const createCoupon = async (req, res) => {
    try {
        const {
            code,
            type,
            value,
            minOrderAmount,
            maxDiscountAmount,
            usageLimit,
            usageLimitPerUser,
            startDate,
            endDate,
            description,
            isActive = true,
        } = req.body;

        if (!code || !type) {
            return res.status(400).json({
                success: false,
                message: 'Code và type là bắt buộc',
            });
        }

        const existingCoupon = await prisma.coupon.findUnique({
            where: { code: code.toUpperCase() },
        });

        if (existingCoupon) {
            return res.status(400).json({
                success: false,
                message: 'Mã coupon đã tồn tại',
            });
        }

        if (!['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'].includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Type không hợp lệ',
            });
        }

        if (type !== 'FREE_SHIPPING' && (!value || value <= 0)) {
            return res.status(400).json({
                success: false,
                message: 'Value phải lớn hơn 0',
            });
        }

        if (type === 'PERCENTAGE' && value > 100) {
            return res.status(400).json({
                success: false,
                message: 'Phần trăm giảm không thể lớn hơn 100',
            });
        }

        const coupon = await prisma.coupon.create({
            data: {
                code: code.toUpperCase(),
                type,
                value: type === 'FREE_SHIPPING' ? 0 : parseFloat(value),
                minOrderAmount: minOrderAmount ? parseFloat(minOrderAmount) : null,
                maxDiscountAmount: maxDiscountAmount ? parseFloat(maxDiscountAmount) : null,
                usageLimit: usageLimit ? parseInt(usageLimit) : null,
                usageLimitPerUser: usageLimitPerUser ? parseInt(usageLimitPerUser) : null,
                startDate: startDate ? new Date(startDate) : null,
                endDate: endDate ? new Date(endDate) : null,
                description,
                isActive,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Tạo coupon thành công',
            data: coupon,
        });
    } catch (error) {
        console.error('Create coupon error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Cập nhật coupon (Admin)
 * @route   PUT /api/coupons/:id
 * @access  Admin
 */
export const updateCoupon = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID không hợp lệ',
            });
        }
        const {
            code,
            type,
            value,
            minOrderAmount,
            maxDiscountAmount,
            usageLimit,
            usageLimitPerUser,
            startDate,
            endDate,
            description,
            isActive,
        } = req.body;

        const existingCoupon = await prisma.coupon.findUnique({
            where: { id },
        });

        if (!existingCoupon) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy coupon',
            });
        }

        if (code && code.toUpperCase() !== existingCoupon.code) {
            const codeExists = await prisma.coupon.findUnique({
                where: { code: code.toUpperCase() },
            });
            if (codeExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Mã coupon đã tồn tại',
                });
            }
        }

        const updateData = {};

        if (code !== undefined) updateData.code = code.toUpperCase();
        if (type !== undefined) updateData.type = type;
        if (value !== undefined) updateData.value = parseFloat(value);
        if (minOrderAmount !== undefined) {
            updateData.minOrderAmount = minOrderAmount ? parseFloat(minOrderAmount) : null;
        }
        if (maxDiscountAmount !== undefined) {
            updateData.maxDiscountAmount = maxDiscountAmount ? parseFloat(maxDiscountAmount) : null;
        }
        if (usageLimit !== undefined) {
            updateData.usageLimit = usageLimit ? parseInt(usageLimit) : null;
        }
        if (usageLimitPerUser !== undefined) {
            updateData.usageLimitPerUser = usageLimitPerUser ? parseInt(usageLimitPerUser) : null;
        }
        if (startDate !== undefined) {
            updateData.startDate = startDate ? new Date(startDate) : null;
        }
        if (endDate !== undefined) {
            updateData.endDate = endDate ? new Date(endDate) : null;
        }
        if (description !== undefined) updateData.description = description;
        if (isActive !== undefined) updateData.isActive = isActive;

        const coupon = await prisma.coupon.update({
            where: { id },
            data: updateData,
        });

        res.json({
            success: true,
            message: 'Cập nhật coupon thành công',
            data: coupon,
        });
    } catch (error) {
        console.error('Update coupon error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Xóa coupon (Admin)
 * @route   DELETE /api/coupons/:id
 * @access  Admin
 */
export const deleteCoupon = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID không hợp lệ',
            });
        }

        const existingCoupon = await prisma.coupon.findUnique({
            where: { id },
            include: { _count: { select: { usages: true } } },
        });

        if (!existingCoupon) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy coupon',
            });
        }

        if (existingCoupon._count.usages > 0) {
            await prisma.coupon.update({
                where: { id },
                data: { isActive: false },
            });

            return res.json({
                success: true,
                message: 'Coupon đã được sử dụng, đã vô hiệu hóa thay vì xóa',
            });
        }

        await prisma.coupon.delete({
            where: { id },
        });

        res.json({
            success: true,
            message: 'Xóa coupon thành công',
        });
    } catch (error) {
        console.error('Delete coupon error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};
