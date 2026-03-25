/**
 * Payment Controller
 * Gầy controller - chỉ xử lý req/res, tất cả logic delegate cho service
 */

import prisma from '../config/db.js';
import PaymentService from '../services/payment/index.js';
import { isPaymentMethodAvailable } from '../config/envValidator.js';

/**
 * @desc    Tạo yêu cầu thanh toán
 * @route   POST /api/payments/create
 * @access  Public
 * @body    { orderId, method: 'VNPAY'|'MOMO'|'SEPAY', bankCode?, requestType? }
 */
export const createPayment = async (req, res) => {
    try {
        const { orderId, method, ...additionalParams } = req.body;

        // Validate inputs
        if (!orderId || !method) {
            return res.status(400).json({
                success: false,
                message: 'Order ID và payment method là bắt buộc',
            });
        }

        // Find order
        const order = await prisma.order.findUnique({
            where: { id: orderId },
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn hàng',
            });
        }

        // Check if already paid
        if (order.paymentStatus === 'PAID') {
            return res.status(400).json({
                success: false,
                message: 'Đơn hàng đã được thanh toán',
            });
        }

        // Check if provider is available
        if (!isPaymentMethodAvailable(method)) {
            return res.status(400).json({
                success: false,
                message: `Phương thức thanh toán ${method} không khả dụng`,
            });
        }

        // Delegate to service
        const result = await PaymentService.create(method, order, req, additionalParams);

        res.json(result);
    } catch (error) {
        console.error('Create payment error:', error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @desc    Xử lý return URL từ payment provider
 * @route   GET /api/payments/return/:provider
 * @access  Public
 * @params  provider - vnpay, momo, sepay, ...
 */
export const handleReturn = async (req, res) => {
    try {
        const { provider } = req.params;

        if (!provider) {
            return res.status(400).json({
                success: false,
                message: 'Provider không được chỉ định',
            });
        }

        // Delegate to service
        await PaymentService.handleReturn(provider, req, res);
    } catch (error) {
        console.error('Handle return error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        res.redirect(
            `${frontendUrl}/checkout/result?status=error&message=${encodeURIComponent(error.message)}`
        );
    }
};

/**
 * @desc    Xử lý webhook/IPN từ payment provider
 * @route   POST /api/payments/webhook/:provider
 * @access  Public (dari payment provider)
 * @params  provider - vnpay, momo, sepay, ...
 */
export const handleWebhook = async (req, res) => {
    try {
        const { provider } = req.params;

        if (!provider) {
            return res.status(400).json({
                success: false,
                message: 'Provider không được chỉ định',
            });
        }

        // Delegate to service
        await PaymentService.handleWebhook(provider, req, res);
    } catch (error) {
        console.error('Handle webhook error:', error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @desc    Lấy thông tin provider (ví dụ: danh sách ngân hàng)
 * @route   GET /api/payments/:provider/info/:action
 * @access  Public
 * @params  provider - vnpay, momo, ...
 * @params  action - banks, ...
 */
export const getProviderInfo = async (req, res) => {
    try {
        const { provider, action } = req.params;

        if (!provider || !action) {
            return res.status(400).json({
                success: false,
                message: 'Provider và action là bắt buộc',
            });
        }

        const result = await PaymentService.getInfo(provider, action);

        res.json(result);
    } catch (error) {
        console.error('Get provider info error:', error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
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
            code: 'SEPAY',
            name: 'SePay',
            description: 'Thanh toán chuyển khoản ngân hàng qua SePay',
            icon: 'sepay',
            enabled: isPaymentMethodAvailable('SEPAY'),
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
        data: methods.filter((m) => m.enabled),
    });
};
