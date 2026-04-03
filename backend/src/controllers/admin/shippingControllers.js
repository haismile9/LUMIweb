import prisma from '../../config/db.js';

/**
 * @desc    Lấy chi tiết phương thức vận chuyển (Admin)
 * @route   GET /api/shipping-methods/:id
 * @access  Admin
 */
export const getShippingMethodById = async (req, res) => {
    try {
        const { id } = req.params;

        const shippingMethod = await prisma.shippingMethod.findUnique({
            where: { id },
        });

        if (!shippingMethod) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy phương thức vận chuyển',
            });
        }

        res.json({
            success: true,
            data: shippingMethod,
        });
    } catch (error) {
        console.error('Get shipping method by id error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Tạo phương thức vận chuyển mới (Admin)
 * @route   POST /api/shipping-methods
 * @access  Admin
 */
export const createShippingMethod = async (req, res) => {
    try {
        const {
            name,
            code,
            description,
            price,
            freeShippingThreshold,
            estimatedDays,
            estimatedDaysMax,
            availableProvinces = [],
            position = 0,
            isActive = true,
        } = req.body;

        if (!name || !code) {
            return res.status(400).json({
                success: false,
                message: 'Name và code là bắt buộc',
            });
        }

        const existingMethod = await prisma.shippingMethod.findUnique({
            where: { code: code.toLowerCase() },
        });

        if (existingMethod) {
            return res.status(400).json({
                success: false,
                message: 'Code đã tồn tại',
            });
        }

        const shippingMethod = await prisma.shippingMethod.create({
            data: {
                name,
                code: code.toLowerCase(),
                description,
                price: price ? parseFloat(price) : 0,
                freeShippingThreshold: freeShippingThreshold ? parseFloat(freeShippingThreshold) : null,
                estimatedDays: estimatedDays ? parseInt(estimatedDays) : null,
                estimatedDaysMax: estimatedDaysMax ? parseInt(estimatedDaysMax) : null,
                availableProvinces,
                position: parseInt(position),
                isActive,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Tạo phương thức vận chuyển thành công',
            data: shippingMethod,
        });
    } catch (error) {
        console.error('Create shipping method error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Cập nhật phương thức vận chuyển (Admin)
 * @route   PUT /api/shipping-methods/:id
 * @access  Admin
 */
export const updateShippingMethod = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            code,
            description,
            price,
            freeShippingThreshold,
            estimatedDays,
            estimatedDaysMax,
            availableProvinces,
            position,
            isActive,
        } = req.body;

        const existingMethod = await prisma.shippingMethod.findUnique({
            where: { id },
        });

        if (!existingMethod) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy phương thức vận chuyển',
            });
        }

        if (code && code.toLowerCase() !== existingMethod.code) {
            const codeExists = await prisma.shippingMethod.findUnique({
                where: { code: code.toLowerCase() },
            });
            if (codeExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Code đã tồn tại',
                });
            }
        }

        const updateData = {};

        if (name !== undefined) updateData.name = name;
        if (code !== undefined) updateData.code = code.toLowerCase();
        if (description !== undefined) updateData.description = description;
        if (price !== undefined) updateData.price = parseFloat(price);
        if (freeShippingThreshold !== undefined) {
            updateData.freeShippingThreshold = freeShippingThreshold ? parseFloat(freeShippingThreshold) : null;
        }
        if (estimatedDays !== undefined) updateData.estimatedDays = estimatedDays ? parseInt(estimatedDays) : null;
        if (estimatedDaysMax !== undefined) updateData.estimatedDaysMax = estimatedDaysMax ? parseInt(estimatedDaysMax) : null;
        if (availableProvinces !== undefined) updateData.availableProvinces = availableProvinces;
        if (position !== undefined) updateData.position = parseInt(position);
        if (isActive !== undefined) updateData.isActive = isActive;

        const shippingMethod = await prisma.shippingMethod.update({
            where: { id },
            data: updateData,
        });

        res.json({
            success: true,
            message: 'Cập nhật phương thức vận chuyển thành công',
            data: shippingMethod,
        });
    } catch (error) {
        console.error('Update shipping method error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Xóa phương thức vận chuyển (Admin)
 * @route   DELETE /api/shipping-methods/:id
 * @access  Admin
 */
export const deleteShippingMethod = async (req, res) => {
    try {
        const { id } = req.params;

        const existingMethod = await prisma.shippingMethod.findUnique({
            where: { id },
        });

        if (!existingMethod) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy phương thức vận chuyển',
            });
        }

        const ordersUsingMethod = await prisma.order.count({
            where: { shippingMethodName: existingMethod.name },
        });

        if (ordersUsingMethod > 0) {
            await prisma.shippingMethod.update({
                where: { id },
                data: { isActive: false },
            });

            return res.json({
                success: true,
                message: 'Phương thức đã được sử dụng, đã vô hiệu hóa thay vì xóa',
            });
        }

        await prisma.shippingMethod.delete({
            where: { id },
        });

        res.json({
            success: true,
            message: 'Xóa phương thức vận chuyển thành công',
        });
    } catch (error) {
        console.error('Delete shipping method error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};
