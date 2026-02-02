/**
 * Payments Controller
 * Xử lý thanh toán VNPay và MoMo
 */

import prisma from '../config/db.js';
import { createVNPayUrl, verifyVNPayCallback, getVNPayBanks } from '../services/vnpayService.js';
import { createMoMoPayment, verifyMoMoCallback, getMoMoResultMessage } from '../services/momoService.js';
import { sendOrderConfirmationEmail } from '../services/orderEmailService.js';
import { isPaymentMethodAvailable } from '../config/envValidator.js';

/**
 * @desc    Tạo thanh toán VNPay
 * @route   POST /api/payments/vnpay/create
 * @access  Public
 */
export const createVNPayPayment = async (req, res) => {
    try {
        const { orderId, bankCode, locale = 'vn' } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: 'Order ID là bắt buộc',
            });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn hàng',
            });
        }

        if (order.paymentStatus === 'PAID') {
            return res.status(400).json({
                success: false,
                message: 'Đơn hàng đã được thanh toán',
            });
        }

        // Get client IP
        const ipAddr = req.headers['x-forwarded-for'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            '127.0.0.1';

        const paymentUrl = createVNPayUrl(order, ipAddr, bankCode, locale);

        // Save payment attempt
        await prisma.order.update({
            where: { id: orderId },
            data: {
                paymentMethod: 'VNPAY',
                paymentData: {
                    method: 'VNPAY',
                    bankCode,
                    createdAt: new Date().toISOString(),
                },
            },
        });

        res.json({
            success: true,
            paymentUrl,
        });
    } catch (error) {
        console.error('Create VNPay payment error:', error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @desc    VNPay Return URL handler (redirect từ VNPay)
 * @route   GET /api/payments/vnpay/return
 * @access  Public
 */
export const vnpayReturn = async (req, res) => {
    try {
        const result = verifyVNPayCallback(req.query);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

        if (!result.isValid) {
            return res.redirect(`${frontendUrl}/checkout/result?status=error&message=Invalid signature`);
        }

        // Find order
        const order = await prisma.order.findUnique({
            where: { orderNumber: result.orderNumber },
        });

        if (!order) {
            return res.redirect(`${frontendUrl}/checkout/result?status=error&message=Order not found`);
        }

        if (result.success) {
            // Update order payment status
            const updatedOrder = await prisma.order.update({
                where: { id: order.id },
                data: {
                    paymentStatus: 'PAID',
                    paidAt: new Date(),
                    transactionId: result.transactionNo,
                    status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
                    paymentData: {
                        method: 'VNPAY',
                        transactionNo: result.transactionNo,
                        bankCode: result.bankCode,
                        payDate: result.payDate,
                        amount: result.amount,
                        responseCode: result.code,
                    },
                },
                include: {
                    items: true,
                    shippingAddress: true,
                },
            });

            // Send confirmation email
            sendOrderConfirmationEmail(updatedOrder).catch(err => {
                console.error('Failed to send confirmation email:', err);
            });

            return res.redirect(
                `${frontendUrl}/checkout/result?status=success&orderNumber=${order.orderNumber}&transactionId=${result.transactionNo}`
            );
        } else {
            // Update payment status to failed
            await prisma.order.update({
                where: { id: order.id },
                data: {
                    paymentStatus: 'FAILED',
                    paymentData: {
                        method: 'VNPAY',
                        responseCode: result.code,
                        message: result.message,
                        failedAt: new Date().toISOString(),
                    },
                },
            });

            return res.redirect(
                `${frontendUrl}/checkout/result?status=failed&orderNumber=${order.orderNumber}&message=${encodeURIComponent(result.message)}`
            );
        }
    } catch (error) {
        console.error('VNPay return error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/checkout/result?status=error&message=${encodeURIComponent(error.message)}`);
    }
};

/**
 * @desc    VNPay IPN handler (server-to-server notification)
 * @route   POST /api/payments/vnpay/ipn
 * @access  Public (VNPay server)
 */
export const vnpayIPN = async (req, res) => {
    try {
        const result = verifyVNPayCallback(req.query);

        if (!result.isValid) {
            return res.json({ RspCode: '97', Message: 'Invalid signature' });
        }

        // Find order
        const order = await prisma.order.findUnique({
            where: { orderNumber: result.orderNumber },
        });

        if (!order) {
            return res.json({ RspCode: '01', Message: 'Order not found' });
        }

        // Check amount
        if (result.amount !== parseFloat(order.total)) {
            return res.json({ RspCode: '04', Message: 'Invalid amount' });
        }

        // Check if already processed
        if (order.paymentStatus === 'PAID') {
            return res.json({ RspCode: '02', Message: 'Order already confirmed' });
        }

        if (result.success) {
            await prisma.order.update({
                where: { id: order.id },
                data: {
                    paymentStatus: 'PAID',
                    paidAt: new Date(),
                    transactionId: result.transactionNo,
                    status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
                    paymentData: {
                        method: 'VNPAY',
                        transactionNo: result.transactionNo,
                        bankCode: result.bankCode,
                        payDate: result.payDate,
                        amount: result.amount,
                    },
                },
            });
        }

        return res.json({ RspCode: '00', Message: 'Confirm Success' });
    } catch (error) {
        console.error('VNPay IPN error:', error);
        return res.json({ RspCode: '99', Message: 'Unknown error' });
    }
};

/**
 * @desc    Lấy danh sách ngân hàng VNPay
 * @route   GET /api/payments/vnpay/banks
 * @access  Public
 */
export const getVNPayBankList = (req, res) => {
    res.json({
        success: true,
        data: getVNPayBanks(),
    });
};

/**
 * @desc    Tạo thanh toán MoMo
 * @route   POST /api/payments/momo/create
 * @access  Public
 */
export const createMoMoPaymentHandler = async (req, res) => {
    try {
        const { orderId, requestType = 'captureWallet' } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: 'Order ID là bắt buộc',
            });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn hàng',
            });
        }

        if (order.paymentStatus === 'PAID') {
            return res.status(400).json({
                success: false,
                message: 'Đơn hàng đã được thanh toán',
            });
        }

        const result = await createMoMoPayment(order, requestType);

        if (result.success) {
            // Save payment attempt
            await prisma.order.update({
                where: { id: orderId },
                data: {
                    paymentMethod: 'MOMO',
                    paymentData: {
                        method: 'MOMO',
                        requestType,
                        momoOrderId: result.orderId,
                        requestId: result.requestId,
                        createdAt: new Date().toISOString(),
                    },
                },
            });

            res.json({
                success: true,
                payUrl: result.payUrl,
                deeplink: result.deeplink,
                qrCodeUrl: result.qrCodeUrl,
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.error,
            });
        }
    } catch (error) {
        console.error('Create MoMo payment error:', error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @desc    MoMo Return URL handler (redirect từ MoMo)
 * @route   GET /api/payments/momo/return
 * @access  Public
 */
export const momoReturn = async (req, res) => {
    try {
        const result = verifyMoMoCallback(req.query);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

        if (!result.isValid) {
            return res.redirect(`${frontendUrl}/checkout/result?status=error&message=Invalid signature`);
        }

        // Find order
        const order = await prisma.order.findUnique({
            where: { orderNumber: result.orderNumber },
        });

        if (!order) {
            return res.redirect(`${frontendUrl}/checkout/result?status=error&message=Order not found`);
        }

        if (result.success) {
            // Update order payment status
            const updatedOrder = await prisma.order.update({
                where: { id: order.id },
                data: {
                    paymentStatus: 'PAID',
                    paidAt: new Date(),
                    transactionId: result.transId,
                    status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
                    paymentData: {
                        method: 'MOMO',
                        transId: result.transId,
                        orderId: result.orderId,
                        amount: result.amount,
                        payType: result.payType,
                    },
                },
                include: {
                    items: true,
                    shippingAddress: true,
                },
            });

            // Send confirmation email
            sendOrderConfirmationEmail(updatedOrder).catch(err => {
                console.error('Failed to send confirmation email:', err);
            });

            return res.redirect(
                `${frontendUrl}/checkout/result?status=success&orderNumber=${order.orderNumber}&transactionId=${result.transId}`
            );
        } else {
            // Update payment status to failed
            await prisma.order.update({
                where: { id: order.id },
                data: {
                    paymentStatus: 'FAILED',
                    paymentData: {
                        method: 'MOMO',
                        resultCode: result.resultCode,
                        message: getMoMoResultMessage(result.resultCode),
                        failedAt: new Date().toISOString(),
                    },
                },
            });

            const errorMessage = getMoMoResultMessage(result.resultCode);
            return res.redirect(
                `${frontendUrl}/checkout/result?status=failed&orderNumber=${order.orderNumber}&message=${encodeURIComponent(errorMessage)}`
            );
        }
    } catch (error) {
        console.error('MoMo return error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/checkout/result?status=error&message=${encodeURIComponent(error.message)}`);
    }
};

/**
 * @desc    MoMo IPN handler (server-to-server notification)
 * @route   POST /api/payments/momo/ipn
 * @access  Public (MoMo server)
 */
export const momoIPN = async (req, res) => {
    try {
        const result = verifyMoMoCallback(req.body);

        if (!result.isValid) {
            return res.status(400).json({ message: 'Invalid signature' });
        }

        // Find order
        const order = await prisma.order.findUnique({
            where: { orderNumber: result.orderNumber },
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Check if already processed
        if (order.paymentStatus === 'PAID') {
            return res.json({ message: 'Order already confirmed' });
        }

        if (result.success) {
            const updatedOrder = await prisma.order.update({
                where: { id: order.id },
                data: {
                    paymentStatus: 'PAID',
                    paidAt: new Date(),
                    transactionId: result.transId,
                    status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
                    paymentData: {
                        method: 'MOMO',
                        transId: result.transId,
                        orderId: result.orderId,
                        amount: result.amount,
                        payType: result.payType,
                    },
                },
                include: {
                    items: true,
                    shippingAddress: true,
                },
            });

            // Send confirmation email
            sendOrderConfirmationEmail(updatedOrder).catch(err => {
                console.error('Failed to send confirmation email:', err);
            });
        }

        // MoMo expects HTTP 204 No Content for successful IPN
        return res.status(204).send();
    } catch (error) {
        console.error('MoMo IPN error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

/**
 * @desc    Lấy danh sách phương thức thanh toán khả dụng
 * @route   GET /api/payments/methods
 * @access  Public
 */
export const getPaymentMethods = (req, res) => {
    const methods = [
        {
            code: 'COD',
            name: 'Thanh toán khi nhận hàng (COD)',
            description: 'Thanh toán bằng tiền mặt khi nhận hàng',
            icon: 'cash',
            enabled: isPaymentMethodAvailable('COD'),
        },
        {
            code: 'VNPAY',
            name: 'VNPay',
            description: 'Thanh toán qua cổng VNPay (ATM, Visa, MasterCard)',
            icon: 'vnpay',
            enabled: isPaymentMethodAvailable('VNPAY'),
        },
        {
            code: 'MOMO',
            name: 'Ví MoMo',
            description: 'Thanh toán qua ví điện tử MoMo',
            icon: 'momo',
            enabled: isPaymentMethodAvailable('MOMO'),
        },
        {
            code: 'BANK_TRANSFER',
            name: 'Chuyển khoản ngân hàng',
            description: 'Chuyển khoản trực tiếp vào tài khoản ngân hàng',
            icon: 'bank',
            enabled: isPaymentMethodAvailable('BANK_TRANSFER'),
        },
    ];

    res.json({
        success: true,
        data: methods.filter(m => m.enabled),
    });
};
