/**
 * MoMo Payment Service
 * Tích hợp thanh toán MoMo cho LUMI Store
 * Documentation: https://developers.momo.vn/
 */

import crypto from 'crypto';
import { getMoMoConfig, sanitizeForLog } from '../config/envValidator.js';

/**
 * Get MoMo config lazily (only when needed)
 * Throws error if not configured
 */
const getConfig = () => {
    return getMoMoConfig();
};

/**
 * Tạo yêu cầu thanh toán MoMo
 * @param {Object} order - Order object từ database
 * @param {string} requestType - Loại thanh toán: captureWallet, payWithATM, payWithCC
 * @returns {Object} { success, payUrl, error }
 */
export const createMoMoPayment = async (order, requestType = 'captureWallet') => {
    try {
        const config = getConfig(); // Throws if not configured
        
        const orderId = `${order.orderNumber}_${Date.now()}`; // Mã đơn hàng unique
        const requestId = orderId; // Mã request unique
        const amount = Math.round(parseFloat(order.total)); // MoMo yêu cầu số nguyên
        const orderInfo = `Thanh toan don hang ${order.orderNumber}`;
        const extraData = Buffer.from(JSON.stringify({
            orderNumber: order.orderNumber,
            orderId: order.id,
        })).toString('base64');

        // Create signature
        const rawSignature = [
            `accessKey=${config.accessKey}`,
            `amount=${amount}`,
            `extraData=${extraData}`,
            `ipnUrl=${config.ipnUrl}`,
            `orderId=${orderId}`,
            `orderInfo=${orderInfo}`,
            `partnerCode=${config.partnerCode}`,
            `redirectUrl=${config.returnUrl}`,
            `requestId=${requestId}`,
            `requestType=${requestType}`,
        ].join('&');

        const signature = crypto
            .createHmac('sha256', config.secretKey)
            .update(rawSignature)
            .digest('hex');

        const requestBody = {
            partnerCode: config.partnerCode,
            accessKey: config.accessKey,
            requestId: requestId,
            amount: amount,
            orderId: orderId,
            orderInfo: orderInfo,
            redirectUrl: config.returnUrl,
            ipnUrl: config.ipnUrl,
            extraData: extraData,
            requestType: requestType,
            signature: signature,
            lang: 'vi',
        };

        // Sanitized logging (không log sensitive data)
        console.log(`💳 [MoMo] Creating payment for order ${order.orderNumber}`);
        console.log(`   Amount: ${amount.toLocaleString('vi-VN')} VND`);
        console.log(`   RequestType: ${requestType}`);

        const response = await fetch(config.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        const result = await response.json();

        if (result.resultCode === 0) {
            console.log(`✅ [MoMo] Payment URL created: ${result.payUrl}`);
            return {
                success: true,
                payUrl: result.payUrl,
                deeplink: result.deeplink,
                qrCodeUrl: result.qrCodeUrl,
                orderId: orderId,
                requestId: requestId,
            };
        } else {
            console.error(`❌ [MoMo] Create payment failed:`, result);
            return {
                success: false,
                error: result.message || 'Không thể tạo thanh toán MoMo',
                resultCode: result.resultCode,
            };
        }
    } catch (error) {
        console.error('❌ [MoMo] Create payment error:', error);
        return {
            success: false,
            error: error.message,
        };
    }
};

/**
 * Xác thực callback/IPN từ MoMo
 * @param {Object} momoData - Data từ MoMo callback
 * @returns {Object} { isValid, success, data, error }
 */
export const verifyMoMoCallback = (momoData) => {
    try {
        const config = getConfig();
        
        const {
            partnerCode,
            orderId,
            requestId,
            amount,
            orderInfo,
            orderType,
            transId,
            resultCode,
            message,
            payType,
            responseTime,
            extraData,
            signature,
        } = momoData;

        // Create signature to verify
        const rawSignature = [
            `accessKey=${config.accessKey}`,
            `amount=${amount}`,
            `extraData=${extraData}`,
            `message=${message}`,
            `orderId=${orderId}`,
            `orderInfo=${orderInfo}`,
            `orderType=${orderType}`,
            `partnerCode=${partnerCode}`,
            `payType=${payType}`,
            `requestId=${requestId}`,
            `responseTime=${responseTime}`,
            `resultCode=${resultCode}`,
            `transId=${transId}`,
        ].join('&');

        const expectedSignature = crypto
            .createHmac('sha256', config.secretKey)
            .update(rawSignature)
            .digest('hex');

        if (signature !== expectedSignature) {
            console.error('❌ [MoMo] Invalid signature');
            return {
                isValid: false,
                error: 'Invalid signature',
            };
        }

        // Decode extraData
        let decodedExtraData = {};
        if (extraData) {
            try {
                decodedExtraData = JSON.parse(Buffer.from(extraData, 'base64').toString('utf-8'));
            } catch (e) {
                console.warn('⚠️ [MoMo] Could not decode extraData');
            }
        }

        const result = {
            isValid: true,
            orderId,
            requestId,
            transId,
            amount: parseInt(amount),
            resultCode: parseInt(resultCode),
            message,
            payType,
            orderNumber: decodedExtraData.orderNumber || orderId.split('_')[0],
            originalOrderId: decodedExtraData.orderId,
        };

        if (resultCode === 0 || resultCode === '0') {
            result.success = true;
            console.log(`✅ [MoMo] Payment successful for ${result.orderNumber}, TransId: ${transId}`);
        } else {
            result.success = false;
            console.log(`❌ [MoMo] Payment failed for ${result.orderNumber}, Code: ${resultCode}`);
        }

        return result;
    } catch (error) {
        console.error('❌ [MoMo] Verify callback error:', error);
        return {
            isValid: false,
            error: error.message,
        };
    }
};

/**
 * Query trạng thái giao dịch MoMo
 * @param {string} orderId - Mã đơn hàng từ MoMo
 * @param {string} requestId - Mã request ban đầu
 */
export const queryMoMoTransaction = async (orderId, requestId) => {
    try {
        const config = getConfig();
        
        const rawSignature = [
            `accessKey=${config.accessKey}`,
            `orderId=${orderId}`,
            `partnerCode=${config.partnerCode}`,
            `requestId=${requestId}`,
        ].join('&');

        const signature = crypto
            .createHmac('sha256', config.secretKey)
            .update(rawSignature)
            .digest('hex');

        const requestBody = {
            partnerCode: config.partnerCode,
            accessKey: config.accessKey,
            requestId: requestId,
            orderId: orderId,
            signature: signature,
            lang: 'vi',
        };

        const queryEndpoint = config.endpoint.replace('/create', '/query');

        const response = await fetch(queryEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        return await response.json();
    } catch (error) {
        console.error('❌ [MoMo] Query transaction error:', error);
        throw error;
    }
};

/**
 * Refund MoMo transaction
 * @param {string} orderId - Mã đơn hàng
 * @param {string} transId - Mã giao dịch MoMo
 * @param {number} amount - Số tiền hoàn
 * @param {string} description - Mô tả
 */
export const refundMoMoTransaction = async (orderId, transId, amount, description = 'Hoan tien') => {
    try {
        const config = getConfig();
        const requestId = `REFUND_${Date.now()}`;
        
        const rawSignature = [
            `accessKey=${config.accessKey}`,
            `amount=${amount}`,
            `description=${description}`,
            `orderId=${orderId}`,
            `partnerCode=${config.partnerCode}`,
            `requestId=${requestId}`,
            `transId=${transId}`,
        ].join('&');

        const signature = crypto
            .createHmac('sha256', config.secretKey)
            .update(rawSignature)
            .digest('hex');

        const requestBody = {
            partnerCode: config.partnerCode,
            accessKey: config.accessKey,
            requestId: requestId,
            orderId: orderId,
            transId: transId,
            amount: amount,
            description: description,
            signature: signature,
            lang: 'vi',
        };

        const refundEndpoint = config.endpoint.replace('/create', '/refund');

        const response = await fetch(refundEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        const result = await response.json();

        if (result.resultCode === 0) {
            console.log(`✅ [MoMo] Refund successful for ${orderId}`);
            return { success: true, data: result };
        } else {
            console.error(`❌ [MoMo] Refund failed:`, result);
            return { success: false, error: result.message, data: result };
        }
    } catch (error) {
        console.error('❌ [MoMo] Refund error:', error);
        throw error;
    }
};

/**
 * Get MoMo result code message
 */
export const getMoMoResultMessage = (resultCode) => {
    const messages = {
        0: 'Giao dịch thành công',
        9000: 'Giao dịch được cấp quyền thành công',
        8000: 'Giao dịch đang được xử lý',
        7000: 'Giao dịch đang được xử lý',
        1000: 'Giao dịch đã được khởi tạo, chờ người dùng xác nhận thanh toán',
        11: 'Truy cập bị từ chối',
        12: 'Phiên bản API không được hỗ trợ cho yêu cầu này',
        13: 'Xác thực doanh nghiệp thất bại',
        20: 'Yêu cầu sai định dạng',
        21: 'Số tiền giao dịch không hợp lệ',
        22: 'Số tiền thanh toán không hợp lệ',
        40: 'RequestId bị trùng',
        41: 'OrderId bị trùng',
        42: 'OrderId không hợp lệ hoặc không tìm thấy',
        43: 'Yêu cầu bị từ chối do xung đột trong quá trình xử lý giao dịch',
        1001: 'Giao dịch thanh toán thất bại do tài khoản người dùng không đủ tiền',
        1002: 'Giao dịch bị từ chối do nhà phát hành tài khoản thanh toán',
        1003: 'Giao dịch bị hủy',
        1004: 'Giao dịch thất bại do số tiền thanh toán vượt quá hạn mức thanh toán của người dùng',
        1005: 'Giao dịch thất bại do url hoặc QR code đã hết hạn',
        1006: 'Giao dịch thất bại do người dùng đã từ chối xác nhận thanh toán',
        1007: 'Giao dịch bị từ chối do hết hạn thời gian chờ thanh toán',
        1026: 'Giao dịch bị giới hạn bởi quy tắc của chương trình khuyến mãi',
        1080: 'Giao dịch hoàn tiền bị từ chối. Giao dịch thanh toán ban đầu không được tìm thấy',
        1081: 'Giao dịch hoàn tiền bị từ chối. Giao dịch thanh toán ban đầu có thể đã được hoàn',
        1088: 'Giao dịch hoàn tiền bị từ chối. Giao dịch thanh toán ban đầu không thành công',
        2001: 'Giao dịch thất bại do thông tin không hợp lệ',
        2007: 'Giao dịch thất bại do liên kết đã bị hủy',
        3001: 'Giao dịch thất bại do liên kết thất bại',
        3002: 'Giao dịch thất bại do liên kết bị hủy',
        3003: 'Giao dịch thất bại do liên kết không tồn tại',
        3004: 'Giao dịch thất bại do liên kết đang chờ xác nhận',
        4001: 'Giao dịch bị hạn chế theo thể lệ chương trình khuyến mãi',
        4010: 'Giao dịch bị hạn chế do người dùng không xác thực',
        4011: 'Giao dịch bị hạn chế do không hỗ trợ phương thức thanh toán',
        4015: 'Giao dịch bị hạn chế do không hỗ trợ OTP',
        4100: 'Giao dịch thất bại do người dùng không đăng nhập thành công',
        10: 'Hệ thống đang được bảo trì',
        99: 'Lỗi không xác định',
    };

    return messages[resultCode] || `Lỗi không xác định (${resultCode})`;
};

export default {
    createMoMoPayment,
    verifyMoMoCallback,
    queryMoMoTransaction,
    refundMoMoTransaction,
    getMoMoResultMessage,
};
