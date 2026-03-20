/**
 * Payment Factory Service
 * Quản lý providers thanh toán và route đến đúng service
 */

import VNPayService from './vnpay.service.js';
import MoMoService from './momo.service.js';
// import SepayService from './sepay.service.js'; // Thêm sau

const PAYMENT_PROVIDERS = {
    VNPAY: VNPayService,
    MOMO: MoMoService,
    // SEPAY: SepayService,
};

/**
 * Factory để lấy payment service dựa trên provider
 * @param {string} method - Tên payment provider (VNPAY, MOMO, SEPAY, ...)
 * @returns {Object} Service instance
 */
const getPaymentService = (method) => {
    const provider = method?.toUpperCase();
    const Service = PAYMENT_PROVIDERS[provider];

    if (!Service) {
        throw new Error(`Unsupported payment method: ${method}`);
    }

    return Service;
};

/**
 * Service chứa các method để xử lý payment
 */
export const PaymentService = {
    /**
     * Tạo yêu cầu thanh toán
     * @param {string} method - Payment method (VNPAY, MOMO, ...)
     * @param {Object} order - Order từ database
     * @param {Object} req - Express request object (for IP, headers)
     * @param {Object} additionalParams - Tham số thêm (bankCode, requestType, ...)
     * @returns {Promise<Object>} Kết quả thanh toán
     */
    async create(method, order, req, additionalParams = {}) {
        const Service = getPaymentService(method);
        return Service.createPayment(order, req, additionalParams);
    },

    /**
     * Xử lý return URL từ payment provider
     * @param {string} provider - Provider name (vnpay, momo, ...)
     * @param {Object} req - Express request object
     * @param {Object} res - Express response object
     * @returns {Promise<void>}
     */
    async handleReturn(provider, req, res) {
        const Service = getPaymentService(provider);
        if (!Service.handleReturn) {
            return res.status(400).json({ 
                success: false,
                message: `Provider ${provider} does not support return handler` 
            });
        }
        return Service.handleReturn(req, res);
    },

    /**
     * Xử lý webhook/IPN từ payment provider
     * @param {string} provider - Provider name (vnpay, momo, ...)
     * @param {Object} req - Express request object
     * @param {Object} res - Express response object
     * @returns {Promise<void>}
     */
    async handleWebhook(provider, req, res) {
        const Service = getPaymentService(provider);
        if (!Service.handleWebhook) {
            return res.status(400).json({ 
                success: false,
                message: `Provider ${provider} does not support webhook` 
            });
        }
        return Service.handleWebhook(req, res);
    },

    /**
     * Lấy thông tin bổ sung từ provider (ví dụ: danh sách ngân hàng)
     * @param {string} provider - Provider name
     * @param {string} action - Action (banks, ...)
     * @returns {Promise<Object>} Kết quả
     */
    async getInfo(provider, action) {
        const Service = getPaymentService(provider);
        if (!Service.getInfo) {
            throw new Error(`Provider ${provider} does not support getInfo`);
        }
        return Service.getInfo(action);
    },

    /**
     * Lấy danh sách providers khả dụng
     * @returns {Array} Danh sách providers
     */
    getAvailableProviders() {
        return Object.keys(PAYMENT_PROVIDERS);
    },
};

export default PaymentService;
