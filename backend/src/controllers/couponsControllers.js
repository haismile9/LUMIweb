import prisma from '../config/db.js';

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

        // Build where clause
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

        // Add usage count to each coupon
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

        // Validate required fields
        if (!code || !type) {
            return res.status(400).json({
                success: false,
                message: 'Code và type là bắt buộc',
            });
        }

        // Check if code already exists
        const existingCoupon = await prisma.coupon.findUnique({
            where: { code: code.toUpperCase() },
        });

        if (existingCoupon) {
            return res.status(400).json({
                success: false,
                message: 'Mã coupon đã tồn tại',
            });
        }

        // Validate type
        if (!['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'].includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Type không hợp lệ',
            });
        }

        // Validate value for PERCENTAGE and FIXED_AMOUNT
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

        // Check if new code conflicts with another coupon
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

        // Nếu coupon đã được sử dụng, chỉ deactivate thay vì xóa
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

/**
 * @desc    Validate coupon (Public - cho checkout)
 * @route   POST /api/coupons/validate
 * @access  Public/User
 */
export const validateCoupon = async (req, res) => {
    try {
        const { code, orderAmount, shippingFee = 0 } = req.body;
        const userId = req.user?.id;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Mã coupon là bắt buộc',
            });
        }

        const coupon = await prisma.coupon.findUnique({
            where: { code: code.toUpperCase() },
            include: {
                _count: { select: { usages: true } },
            },
        });

        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: 'Mã giảm giá không tồn tại',
            });
        }

        // Check if active
        if (!coupon.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Mã giảm giá đã hết hiệu lực',
            });
        }

        // Check validity period
        const now = new Date();
        if (coupon.validFrom && now < coupon.validFrom) {
            return res.status(400).json({
                success: false,
                message: 'Mã giảm giá chưa có hiệu lực',
            });
        }
        if (coupon.validTo && now > coupon.validTo) {
            return res.status(400).json({
                success: false,
                message: 'Mã giảm giá đã hết hạn',
            });
        }

        // Check usage limit
        if (coupon.usageLimit && coupon._count.usages >= coupon.usageLimit) {
            return res.status(400).json({
                success: false,
                message: 'Mã giảm giá đã hết lượt sử dụng',
            });
        }

        // Check per-user limit
        if (userId && coupon.usageLimitPerUser) {
            const userUsages = await prisma.couponUsage.count({
                where: {
                    couponId: coupon.id,
                    userId: userId,
                },
            });
            if (userUsages >= coupon.usageLimitPerUser) {
                return res.status(400).json({
                    success: false,
                    message: 'Bạn đã sử dụng hết lượt cho mã này',
                });
            }
        }

        // Check minimum order amount
        if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
            return res.status(400).json({
                success: false,
                message: `Đơn hàng tối thiểu ${coupon.minOrderAmount.toLocaleString('vi-VN')}đ để sử dụng mã này`,
            });
        }

        // Calculate discount
        let discountAmount = 0;
        let discountShipping = 0;

        switch (coupon.type) {
            case 'PERCENTAGE':
                discountAmount = (orderAmount * coupon.value) / 100;
                if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
                    discountAmount = coupon.maxDiscountAmount;
                }
                break;

            case 'FIXED_AMOUNT':
                discountAmount = Math.min(coupon.value, orderAmount);
                break;

            case 'FREE_SHIPPING':
                discountShipping = shippingFee;
                break;
        }

        res.json({
            success: true,
            message: 'Mã giảm giá hợp lệ',
            data: {
                coupon: {
                    id: coupon.id,
                    code: coupon.code,
                    type: coupon.type,
                    value: coupon.value,
                    description: coupon.description,
                },
                discountAmount,
                discountShipping,
                totalDiscount: discountAmount + discountShipping,
            },
        });
    } catch (error) {
        console.error('Validate coupon error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Apply coupon to order (internal use)
 * @param   {Object} coupon - Coupon object
 * @param   {number} orderAmount - Order subtotal
 * @param   {number} shippingFee - Shipping fee
 * @param   {number} userId - User ID
 * @returns {Object} { success, discountAmount, discountShipping, error }
 */
export const applyCouponToOrder = async (coupon, orderAmount, shippingFee = 0, userId = null) => {
    try {
        // Check if active
        if (!coupon.isActive) {
            return { success: false, error: 'Mã giảm giá đã hết hiệu lực' };
        }

        // Check validity period
        const now = new Date();
        if (coupon.validFrom && now < coupon.validFrom) {
            return { success: false, error: 'Mã giảm giá chưa có hiệu lực' };
        }
        if (coupon.validTo && now > coupon.validTo) {
            return { success: false, error: 'Mã giảm giá đã hết hạn' };
        }

        // Count current usages
        const usageCount = await prisma.couponUsage.count({
            where: { couponId: coupon.id },
        });

        if (coupon.usageLimit && usageCount >= coupon.usageLimit) {
            return { success: false, error: 'Mã giảm giá đã hết lượt sử dụng' };
        }

        // Check per-user limit
        if (userId && coupon.usageLimitPerUser) {
            const userUsages = await prisma.couponUsage.count({
                where: {
                    couponId: coupon.id,
                    userId: userId,
                },
            });
            if (userUsages >= coupon.usageLimitPerUser) {
                return { success: false, error: 'Bạn đã sử dụng hết lượt cho mã này' };
            }
        }

        // Check minimum order amount
        if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
            return {
                success: false,
                error: `Đơn hàng tối thiểu ${coupon.minOrderAmount.toLocaleString('vi-VN')}đ`,
            };
        }

        // Calculate discount
        let discountAmount = 0;
        let discountShipping = 0;

        switch (coupon.type) {
            case 'PERCENTAGE':
                discountAmount = (orderAmount * coupon.value) / 100;
                if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
                    discountAmount = coupon.maxDiscountAmount;
                }
                break;

            case 'FIXED_AMOUNT':
                discountAmount = Math.min(coupon.value, orderAmount);
                break;

            case 'FREE_SHIPPING':
                discountShipping = shippingFee;
                break;
        }

        return {
            success: true,
            discountAmount,
            discountShipping,
        };
    } catch (error) {
        console.error('Apply coupon error:', error);
        return { success: false, error: error.message };
    }
};
