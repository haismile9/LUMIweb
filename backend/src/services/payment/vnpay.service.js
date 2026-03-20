/**
 * VNPay Payment Service
 * Tích hợp thanh toán VNPay
 */

import prisma from '../../config/db.js';
import {
    createVNPayUrl,
    verifyVNPayCallback,
    getVNPayBanks,
} from '../vnpayService.js';
import { sendOrderConfirmationEmail } from '../orderEmailService.js';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

/**
 * Xử lý tạo yêu cầu thanh toán VNPay
 */
const createPayment = async (order, req, additionalParams = {}) => {
    const { bankCode = '', locale = 'vn' } = additionalParams;

    // Get client IP
    const ipAddr =
        req.headers['x-forwarded-for'] ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        '127.0.0.1';

    const paymentUrl = createVNPayUrl(order, ipAddr, bankCode, locale);

    // Save payment attempt
    await prisma.order.update({
        where: { id: order.id },
        data: {
            paymentMethod: 'VNPAY',
            paymentData: {
                method: 'VNPAY',
                bankCode,
                createdAt: new Date().toISOString(),
            },
        },
    });

    return {
        success: true,
        paymentUrl,
    };
};

/**
 * Xử lý return URL từ VNPay (user redirect sau thanh toán)
 */
const handleReturn = async (req, res) => {
    const result = verifyVNPayCallback(req.query);

    if (!result.isValid) {
        return res.redirect(
            `${FRONTEND_URL}/checkout/result?status=error&message=Invalid signature`
        );
    }

    // Find order
    const order = await prisma.order.findUnique({
        where: { orderNumber: result.orderNumber },
    });

    if (!order) {
        return res.redirect(
            `${FRONTEND_URL}/checkout/result?status=error&message=Order not found`
        );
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

        // Send confirmation email (async, don't wait)
        sendOrderConfirmationEmail(updatedOrder).catch((err) => {
            console.error('Failed to send confirmation email:', err);
        });

        return res.redirect(
            `${FRONTEND_URL}/checkout/result?status=success&orderNumber=${order.orderNumber}&transactionId=${result.transactionNo}`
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
            `${FRONTEND_URL}/checkout/result?status=failed&orderNumber=${order.orderNumber}&message=${encodeURIComponent(result.message)}`
        );
    }
};

/**
 * Xử lý webhook/IPN từ VNPay (server-to-server notification)
 * VNPay sẽ gửi request tới endpoint này để xác nhận payment
 */
const handleWebhook = async (req, res) => {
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
                },
            },
            include: {
                items: true,
                shippingAddress: true,
            },
        });

        // Send confirmation email (async, don't wait)
        sendOrderConfirmationEmail(updatedOrder).catch((err) => {
            console.error('Failed to send confirmation email:', err);
        });
    }

    return res.json({ RspCode: '00', Message: 'Confirm Success' });
};

/**
 * Lấy thông tin bổ sung (danh sách ngân hàng, v.v.)
 */
const getInfo = async (action) => {
    if (action === 'banks') {
        return {
            success: true,
            data: getVNPayBanks(),
        };
    }
    throw new Error(`Unknown action: ${action}`);
};

export default {
    createPayment,
    handleReturn,
    handleWebhook,
    getInfo,
};
