/**
 * MoMo Payment Service
 * Tích hợp thanh toán MoMo
 */

import prisma from '../../config/db.js';
import {
    createMoMoPayment,
    verifyMoMoCallback,
    getMoMoResultMessage,
} from '../momoService.js';
import { sendOrderConfirmationEmail } from '../orderEmailService.js';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

/**
 * Xử lý tạo yêu cầu thanh toán MoMo
 */
const createPayment = async (order, req, additionalParams = {}) => {
    const { requestType = 'captureWallet' } = additionalParams;

    const result = await createMoMoPayment(order, requestType);

    if (result.success) {
        // Save payment attempt
        await prisma.order.update({
            where: { id: order.id },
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

        return {
            success: true,
            payUrl: result.payUrl,
            deeplink: result.deeplink,
            qrCodeUrl: result.qrCodeUrl,
        };
    } else {
        throw new Error(result.error || 'Failed to create MoMo payment');
    }
};

/**
 * Xử lý return URL từ MoMo (user redirect sau thanh toán)
 */
const handleReturn = async (req, res) => {
    const result = verifyMoMoCallback(req.query);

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

        // Send confirmation email (async, don't wait)
        sendOrderConfirmationEmail(updatedOrder).catch((err) => {
            console.error('Failed to send confirmation email:', err);
        });

        return res.redirect(
            `${FRONTEND_URL}/checkout/result?status=success&orderNumber=${order.orderNumber}&transactionId=${result.transId}`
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
            `${FRONTEND_URL}/checkout/result?status=failed&orderNumber=${order.orderNumber}&message=${encodeURIComponent(errorMessage)}`
        );
    }
};

/**
 * Xử lý webhook/IPN từ MoMo (server-to-server notification)
 */
const handleWebhook = async (req, res) => {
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

        // Send confirmation email (async, don't wait)
        sendOrderConfirmationEmail(updatedOrder).catch((err) => {
            console.error('Failed to send confirmation email:', err);
        });
    }

    // MoMo expects HTTP 204 No Content for successful IPN
    return res.status(204).send();
};

export default {
    createPayment,
    handleReturn,
    handleWebhook,
};
