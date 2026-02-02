import prisma from '../config/db.js';
import { applyCouponToOrder } from './couponsControllers.js';
import { 
    sendOrderConfirmationEmail, 
    sendOrderStatusUpdateEmail,
    sendTrackingUpdateEmail 
} from '../services/orderEmailService.js';

// GET ORDER STATS - GET /api/orders/stats
export const getOrderStats = async (req, res) => {
    try {
        // Get total orders count
        const totalOrders = await prisma.order.count();

        // Get pending orders count
        const pendingOrders = await prisma.order.count({
            where: {
                status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] }
            }
        });

        // Get completed orders count
        const completedOrders = await prisma.order.count({
            where: {
                status: 'DELIVERED'
            }
        });

        // Get total revenue from completed orders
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

// Helper: Generate unique order number
const generateOrderNumber = async () => {
    const year = new Date().getFullYear();
    const lastOrder = await prisma.order.findFirst({
        where: {
            orderNumber: {
                startsWith: `ORD-${year}-`,
            },
        },
        orderBy: { createdAt: 'desc' },
    });

    let nextNumber = 1;
    if (lastOrder) {
        const lastNumber = parseInt(lastOrder.orderNumber.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `ORD-${year}-${String(nextNumber).padStart(4, '0')}`;
};

// CREATE ORDER - POST /api/orders
export const createOrder = async (req, res) => {
    try {
        const {
            items, // [{ productId, variantId, quantity }]
            email,
            phone,
            shippingAddress,
            billingAddress,
            shippingMethodCode, // Mã phương thức vận chuyển
            paymentMethod,
            couponCode, // Mã giảm giá
            customerNote,
        } = req.body;

        const userId = req.user?.id; // From auth middleware (optional)
        
        console.log('📦 [createOrder] Request details:');
        console.log('   - req.user:', req.user ? `${req.user.email} (${req.user.id})` : 'null');
        console.log('   - userId:', userId || 'null');
        console.log('   - email:', email);
        console.log('   - shippingMethodCode:', shippingMethodCode);
        console.log('   - couponCode:', couponCode);

        // Validate items
        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Order must have at least one item' });
        }

        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        // Calculate order totals
        let subtotal = 0;
        const orderItems = [];

        for (const item of items) {
            const variant = await prisma.productVariant.findUnique({
                where: { id: item.variantId },
                include: {
                    product: {
                        include: {
                            images: { take: 1, orderBy: { position: 'asc' } },
                        },
                    },
                },
            });

            if (!variant) {
                return res.status(400).json({
                    message: `Variant ${item.variantId} not found`,
                });
            }

            if (!variant.product.availableForSale) {
                return res.status(400).json({
                    message: `Product "${variant.product.title}" is not available for sale`,
                });
            }

            if (variant.inventoryQuantity < item.quantity) {
                return res.status(400).json({
                    message: `Insufficient stock for "${variant.product.title}"`,
                });
            }

            const itemTotal = parseFloat(variant.price) * item.quantity;
            subtotal += itemTotal;

            orderItems.push({
                productId: variant.productId,
                variantId: variant.id,
                title: variant.product.title,
                variantTitle: variant.title,
                sku: variant.sku,
                quantity: item.quantity,
                price: variant.price,
                total: itemTotal,
                imageUrl: variant.product.images[0]?.url || null,
            });
        }

        // ==================== SHIPPING FEE ====================
        let shippingCost = 0;
        let shippingMethodName = null;

        if (shippingMethodCode) {
            const shippingMethod = await prisma.shippingMethod.findUnique({
                where: { code: shippingMethodCode.toLowerCase() },
            });

            if (!shippingMethod) {
                return res.status(400).json({
                    message: 'Phương thức vận chuyển không tồn tại',
                });
            }

            if (!shippingMethod.isActive) {
                return res.status(400).json({
                    message: 'Phương thức vận chuyển không khả dụng',
                });
            }

            // Check min/max order amount
            if (shippingMethod.minOrderAmount && subtotal < shippingMethod.minOrderAmount) {
                return res.status(400).json({
                    message: `Đơn tối thiểu ${shippingMethod.minOrderAmount.toLocaleString('vi-VN')}đ cho phương thức này`,
                });
            }

            if (shippingMethod.maxOrderAmount && subtotal > shippingMethod.maxOrderAmount) {
                return res.status(400).json({
                    message: `Đơn tối đa ${shippingMethod.maxOrderAmount.toLocaleString('vi-VN')}đ cho phương thức này`,
                });
            }

            shippingCost = shippingMethod.price;
            shippingMethodName = shippingMethod.name;
        }

        // ==================== COUPON ====================
        let discount = 0;
        let appliedCoupon = null;

        if (couponCode) {
            const coupon = await prisma.coupon.findUnique({
                where: { code: couponCode.toUpperCase() },
            });

            if (!coupon) {
                return res.status(400).json({
                    message: 'Mã giảm giá không tồn tại',
                });
            }

            const couponResult = await applyCouponToOrder(coupon, subtotal, shippingCost, userId);

            if (!couponResult.success) {
                return res.status(400).json({
                    message: couponResult.error,
                });
            }

            discount = couponResult.discountAmount;
            
            // Nếu là FREE_SHIPPING, giảm tiền ship
            if (couponResult.discountShipping > 0) {
                shippingCost = Math.max(0, shippingCost - couponResult.discountShipping);
            }

            appliedCoupon = coupon;
        }

        // Calculate final total
        const tax = 0; // TODO: Calculate tax if needed
        const total = subtotal + shippingCost + tax - discount;

        // Create shipping address
        let shippingAddressId = null;
        if (shippingAddress) {
            const createdShippingAddress = await prisma.address.create({
                data: {
                    ...shippingAddress,
                    userId,
                },
            });
            shippingAddressId = createdShippingAddress.id;
        }

        // Create billing address
        let billingAddressId = null;
        if (billingAddress) {
            const createdBillingAddress = await prisma.address.create({
                data: {
                    ...billingAddress,
                    userId,
                },
            });
            billingAddressId = createdBillingAddress.id;
        }

        // Generate order number
        const orderNumber = await generateOrderNumber();

        // Create order
        const order = await prisma.order.create({
            data: {
                orderNumber,
                userId,
                email,
                phone,
                status: 'PENDING',
                paymentStatus: 'PENDING',
                fulfillmentStatus: 'UNFULFILLED',
                subtotal,
                shippingCost,
                tax,
                discount,
                total,
                discountCode: couponCode?.toUpperCase() || null,
                couponId: appliedCoupon?.id || null,
                shippingMethod: shippingMethodCode?.toUpperCase() || null,
                shippingMethodName,
                paymentMethod,
                customerNote,
                shippingAddressId,
                billingAddressId,
                items: {
                    create: orderItems,
                },
            },
            include: {
                items: {
                    include: {
                        product: true,
                        variant: true,
                    },
                },
                shippingAddress: true,
                billingAddress: true,
                user: true,
            },
        });

        // Track coupon usage
        if (appliedCoupon) {
            await prisma.couponUsage.create({
                data: {
                    couponId: appliedCoupon.id,
                    userId: userId || null,
                    orderId: order.id,
                    discountAmount: discount,
                },
            });
            console.log(`✅ [createOrder] Coupon ${appliedCoupon.code} applied, discount: ${discount}`);
        }

        // Update inventory
        for (const item of items) {
            await prisma.productVariant.update({
                where: { id: item.variantId },
                data: {
                    inventoryQuantity: {
                        decrement: item.quantity,
                    },
                },
            });
        }

        // Clear cart after successful order (if cartId provided)
        const { cartId } = req.body;
        if (cartId) {
            try {
                await prisma.cartItem.deleteMany({
                    where: { cartId },
                });
                console.log(`✅ [createOrder] Cart ${cartId} cleared after order creation`);
            } catch (cartError) {
                console.warn(`⚠️ [createOrder] Failed to clear cart ${cartId}:`, cartError.message);
                // Don't fail the order creation if cart clearing fails
            }
        }

        // Send confirmation email (async, don't block response)
        sendOrderConfirmationEmail(order).catch(err => {
            console.error('Failed to send order confirmation email:', err);
        });

        res.status(201).json({
            message: 'Order created successfully',
            order,
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET ALL ORDERS - GET /api/orders (Admin)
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

// GET ORDER BY ID - GET /api/orders/:id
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

// GET ORDER BY NUMBER - GET /api/orders/number/:orderNumber
export const getOrderByNumber = async (req, res) => {
    try {
        const { orderNumber } = req.params;
        const { email } = req.query;
        const userId = req.user?.id; // From auth middleware if authenticated

        // If user is authenticated, don't require email
        if (!userId && !email) {
            return res.status(400).json({ 
                message: 'Email is required to view order' 
            });
        }

        const order = await prisma.order.findUnique({
            where: { orderNumber },
            include: {
                items: {
                    include: {
                        product: true,
                        variant: true,
                    },
                },
                shippingAddress: true,
                billingAddress: true,
            },
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Verify access: either userId matches OR email matches
        if (userId) {
            // Authenticated user - verify userId
            if (order.userId !== userId) {
                return res.status(403).json({ 
                    message: 'You do not have permission to view this order' 
                });
            }
        } else {
            // Guest/unauthenticated - verify email
            if (order.email.toLowerCase() !== email.toLowerCase()) {
                return res.status(403).json({ 
                    message: 'Email does not match order records' 
                });
            }
        }

        res.status(200).json({ data: order });
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET MY ORDERS - GET /api/orders/me (Authenticated user)
export const getMyOrders = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 10 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where: { userId },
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
                    shippingAddress: true,
                    billingAddress: true,
                },
            }),
            prisma.order.count({ where: { userId } }),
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
        console.error('Error fetching user orders:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// UPDATE ORDER STATUS - PATCH /api/orders/:id/status
export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        // Get current order to compare status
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

        // Send status update email (async)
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

// UPDATE PAYMENT STATUS - PATCH /api/orders/:id/payment-status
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

// CANCEL ORDER - POST /api/orders/:id/cancel
export const cancelOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const order = await prisma.order.findUnique({
            where: { id },
            include: { items: true },
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(order.status)) {
            return res.status(400).json({
                message: `Cannot cancel order with status: ${order.status}`,
            });
        }

        // Restore inventory
        for (const item of order.items) {
            await prisma.productVariant.update({
                where: { id: item.variantId },
                data: {
                    inventoryQuantity: {
                        increment: item.quantity,
                    },
                },
            });
        }

        // Update order
        const updatedOrder = await prisma.order.update({
            where: { id },
            data: {
                status: 'CANCELLED',
                cancelledAt: new Date(),
                staffNote: reason || 'Order cancelled by customer',
            },
        });

        res.status(200).json({
            message: 'Order cancelled successfully',
            order: updatedOrder,
        });
    } catch (error) {
        console.error('Error cancelling order:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// UPDATE TRACKING - PATCH /api/orders/:id/tracking (Admin)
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

        // Chỉ cho phép cập nhật tracking cho đơn đã xác nhận hoặc đang xử lý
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

        // Nếu có trackingNumber, tự động chuyển status sang SHIPPED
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

        // Send tracking email to customer (async)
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
