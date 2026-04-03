import prisma from '../config/db.js';

/**
 * @desc    Lấy danh sách phương thức vận chuyển (Public)
 * @route   GET /api/shipping-methods
 * @access  Public
 */
export const getShippingMethods = async (req, res) => {
    try {
        const { isActive } = req.query;

        const where = {};
        
        // Nếu không phải admin, chỉ lấy active methods
        if (!req.user || req.user.role !== 'ADMIN') {
            where.isActive = true;
        } else if (isActive !== undefined) {
            where.isActive = isActive === 'true';
        }

        const shippingMethods = await prisma.shippingMethod.findMany({
            where,
            orderBy: [
                { position: 'asc' },
                { price: 'asc' },
            ],
        });

        res.json({
            success: true,
            data: shippingMethods,
        });
    } catch (error) {
        console.error('Get shipping methods error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Tính phí vận chuyển dựa trên phương thức và giá trị đơn hàng
 * @route   POST /api/shipping-methods/calculate
 * @access  Public
 */
export const calculateShippingFee = async (req, res) => {
    try {
        const { methodCode, orderAmount } = req.body;

        if (!methodCode) {
            return res.status(400).json({
                success: false,
                message: 'Mã phương thức vận chuyển là bắt buộc',
            });
        }

        const shippingMethod = await prisma.shippingMethod.findUnique({
            where: { code: methodCode.toLowerCase() },
        });

        if (!shippingMethod) {
            return res.status(404).json({
                success: false,
                message: 'Phương thức vận chuyển không tồn tại',
            });
        }

        if (!shippingMethod.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Phương thức vận chuyển không khả dụng',
            });
        }

        // Check order amount constraints
        if (shippingMethod.minOrderAmount && orderAmount < shippingMethod.minOrderAmount) {
            return res.status(400).json({
                success: false,
                message: `Đơn hàng tối thiểu ${shippingMethod.minOrderAmount.toLocaleString('vi-VN')}đ cho phương thức này`,
            });
        }

        if (shippingMethod.maxOrderAmount && orderAmount > shippingMethod.maxOrderAmount) {
            return res.status(400).json({
                success: false,
                message: `Đơn hàng tối đa ${shippingMethod.maxOrderAmount.toLocaleString('vi-VN')}đ cho phương thức này`,
            });
        }

        res.json({
            success: true,
            data: {
                method: {
                    id: shippingMethod.id,
                    name: shippingMethod.name,
                    code: shippingMethod.code,
                    description: shippingMethod.description,
                    estimatedDays: shippingMethod.estimatedDays,
                },
                shippingFee: shippingMethod.price,
            },
        });
    } catch (error) {
        console.error('Calculate shipping fee error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};
