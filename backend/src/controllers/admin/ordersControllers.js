import prisma from '../../config/db.js';
import {
    sendOrderStatusUpdateEmail,
    sendTrackingUpdateEmail
} from '../../services/orderEmailService.js';

/**
 * @desc    Thống kê đơn hàng (Admin)
 * @route   GET /api/orders/stats/summary
 * @access  Admin
 */
export const getOrderStats = async (req, res) => {
    try {
        const totalOrders = await prisma.order.count();

        const pendingOrders = await prisma.order.count({
            where: {
                status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] }
            }
        });

        const completedOrders = await prisma.order.count({
            where: {
                status: 'DELIVERED'
            }
        });

        const revenueResult = await prisma.order.aggregate({
            where: {
                status: 'DELIVERED',
                paymentStatus: 'PAID'
            },
            _sum: {
                total: true
            }
        });

        const totalRevenue = revenueResult._sum.total || '0';

        res.status(200).json({
            total: totalOrders,
            pending: pendingOrders,
            completed: completedOrders,
            revenue: totalRevenue
        });
    } catch (error) {
        console.error('Error fetching order stats:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Lấy danh sách đơn hàng (Admin)
 * @route   GET /api/orders
 * @access  Admin
 */
export const getOrders = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            status,
            paymentStatus,
            fulfillmentStatus,
            search,
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const where = {};

        if (status) where.status = status;
        if (paymentStatus) where.paymentStatus = paymentStatus;
        if (fulfillmentStatus) where.fulfillmentStatus = fulfillmentStatus;
        if (search) {
            where.OR = [
                { orderNumber: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' },
                include: {
                    items: {
                        include: {
                            product: true,
                            variant: true,
                        },
                    },
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    shippingAddress: true,
                    billingAddress: true,
                },
            }),
            prisma.order.count({ where }),
        ]);

        res.status(200).json({
            data: orders,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Lấy chi tiết đơn hàng theo ID (Admin)
 * @route   GET /api/orders/:id
 * @access  Admin
 */
export const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                items: {
                    include: {
                        product: true,
                        variant: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                    },
                },
                shippingAddress: true,
                billingAddress: true,
            },
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.status(200).json(order);
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật trạng thái đơn hàng (Admin)
 * @route   PATCH /api/orders/:id/status
 * @access  Admin
 */
export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const currentOrder = await prisma.order.findUnique({
            where: { id },
            select: { status: true, email: true },
        });

        if (!currentOrder) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const oldStatus = currentOrder.status;

        const order = await prisma.order.update({
            where: { id },
            data: {
                status,
                ...(status === 'DELIVERED' && { fulfilledAt: new Date() }),
                ...(status === 'CANCELLED' && { cancelledAt: new Date() }),
            },
            include: {
                items: true,
                shippingAddress: true,
            },
        });

        if (oldStatus !== status) {
            sendOrderStatusUpdateEmail(order, status, oldStatus).catch(err => {
                console.error('Failed to send status update email:', err);
            });
        }

        res.status(200).json({
            message: 'Order status updated',
            order,
        });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật trạng thái thanh toán (Admin)
 * @route   PATCH /api/orders/:id/payment-status
 * @access  Admin
 */
export const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { paymentStatus, transactionId } = req.body;

        const validStatuses = ['PENDING', 'AUTHORIZED', 'PAID', 'PARTIALLY_PAID', 'REFUNDED', 'PARTIALLY_REFUNDED', 'FAILED'];
        if (!validStatuses.includes(paymentStatus)) {
            return res.status(400).json({ message: 'Invalid payment status' });
        }

        const order = await prisma.order.update({
            where: { id },
            data: {
                paymentStatus,
                transactionId,
                ...(paymentStatus === 'PAID' && { paidAt: new Date() }),
            },
        });

        res.status(200).json({
            message: 'Payment status updated',
            order,
        });
    } catch (error) {
        console.error('Error updating payment status:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật tracking đơn hàng (Admin)
 * @route   PATCH /api/orders/:id/tracking
 * @access  Admin
 */
export const updateOrderTracking = async (req, res) => {
    try {
        const { id } = req.params;
        const { trackingNumber, trackingCompany, trackingUrl, staffNote } = req.body;

        const order = await prisma.order.findUnique({
            where: { id },
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (!['CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(order.status)) {
            return res.status(400).json({
                message: `Cannot update tracking for order with status: ${order.status}`,
            });
        }

        const updateData = {};

        if (trackingNumber !== undefined) updateData.trackingNumber = trackingNumber;
        if (trackingCompany !== undefined) updateData.trackingCompany = trackingCompany;
        if (trackingUrl !== undefined) updateData.trackingUrl = trackingUrl;
        if (staffNote !== undefined) updateData.staffNote = staffNote;

        if (trackingNumber && order.status !== 'SHIPPED') {
            updateData.status = 'SHIPPED';
            updateData.fulfillmentStatus = 'FULFILLED';
        }

        const updatedOrder = await prisma.order.update({
            where: { id },
            data: updateData,
            include: {
                items: true,
                shippingAddress: true,
                user: {
                    select: { id: true, name: true, email: true },
                },
            },
        });

        if (trackingNumber && trackingNumber !== order.trackingNumber) {
            sendTrackingUpdateEmail(updatedOrder).catch(err => {
                console.error('Failed to send tracking email:', err);
            });
        }

        console.log(`📦 [updateOrderTracking] Order ${order.orderNumber} tracking updated:`, {
            trackingNumber,
            trackingCompany,
            status: updatedOrder.status,
        });

        res.status(200).json({
            message: 'Cập nhật tracking thành công',
            order: updatedOrder,
        });
    } catch (error) {
        console.error('Error updating order tracking:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};