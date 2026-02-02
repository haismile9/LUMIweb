/**
 * VNPay Payment Service
 * Tích hợp thanh toán VNPay cho LUMI Store
 * Documentation: https://sandbox.vnpayment.vn/apis/
 */

import crypto from 'crypto';
import querystring from 'qs';
import dateFormat from 'dateformat';
import { getVNPayConfig, sanitizeForLog } from '../config/envValidator.js';

/**
 * Get VNPay config lazily (only when needed)
 * Throws error if not configured
 */
const getConfig = () => {
    return getVNPayConfig();
};

/**
 * Sort object alphabetically
 */
const sortObject = (obj) => {
    const sorted = {};
    const keys = Object.keys(obj).sort();
    for (const key of keys) {
        sorted[key] = encodeURIComponent(obj[key]).replace(/%20/g, '+');
    }
    return sorted;
};

/**
 * Tạo URL thanh toán VNPay
 * @param {Object} order - Order object từ database
 * @param {string} ipAddr - IP address của khách hàng
 * @param {string} bankCode - Mã ngân hàng (optional)
 * @param {string} locale - Ngôn ngữ (vn/en)
 * @returns {string} URL thanh toán
 */
export const createVNPayUrl = (order, ipAddr, bankCode = '', locale = 'vn') => {
    const config = getConfig(); // Throws if not configured
    
    const date = new Date();
    const createDate = dateFormat(date, 'yyyymmddHHMMss');
    const orderId = dateFormat(date, 'HHMMss'); // VNPay yêu cầu orderId ngắn

    const amount = Math.round(parseFloat(order.total)); // VNPay yêu cầu số nguyên

    let vnp_Params = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: config.vnp_TmnCode,
        vnp_Locale: locale,
        vnp_CurrCode: 'VND',
        vnp_TxnRef: `${order.orderNumber}_${orderId}`, // Mã giao dịch unique
        vnp_OrderInfo: `Thanh toan don hang ${order.orderNumber}`,
        vnp_OrderType: 'other',
        vnp_Amount: amount * 100, // VNPay yêu cầu nhân 100
        vnp_ReturnUrl: config.vnp_ReturnUrl,
        vnp_IpAddr: ipAddr,
        vnp_CreateDate: createDate,
    };

    if (bankCode) {
        vnp_Params['vnp_BankCode'] = bankCode;
    }

    // Sort params
    vnp_Params = sortObject(vnp_Params);

    // Create signature
    const signData = querystring.stringify(vnp_Params, { encode: false });
    const hmac = crypto.createHmac('sha512', config.vnp_HashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
    vnp_Params['vnp_SecureHash'] = signed;

    // Build URL
    const paymentUrl = config.vnp_Url + '?' + querystring.stringify(vnp_Params, { encode: false });

    // Sanitized logging (không log sensitive data)
    console.log(`💳 [VNPay] Payment URL created for order ${order.orderNumber}`);
    console.log(`   Amount: ${amount.toLocaleString('vi-VN')} VND`);
    console.log(`   TxnRef: ${vnp_Params.vnp_TxnRef}`);

    return paymentUrl;
};

/**
 * Xác thực callback từ VNPay
 * @param {Object} vnp_Params - Query params từ VNPay callback
 * @returns {Object} { isValid, code, message, data }
 */
export const verifyVNPayCallback = (vnp_Params) => {
    const config = getConfig();
    const secureHash = vnp_Params['vnp_SecureHash'];

    // Remove hash params
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    // Sort params
    const sortedParams = sortObject(vnp_Params);
    const signData = querystring.stringify(sortedParams, { encode: false });

    // Create signature to compare
    const hmac = crypto.createHmac('sha512', config.vnp_HashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (secureHash !== signed) {
        console.error('❌ [VNPay] Invalid signature');
        return {
            isValid: false,
            code: '97',
            message: 'Invalid signature',
        };
    }

    // Parse response
    const responseCode = vnp_Params['vnp_ResponseCode'];
    const transactionNo = vnp_Params['vnp_TransactionNo'];
    const txnRef = vnp_Params['vnp_TxnRef'];
    const amount = parseInt(vnp_Params['vnp_Amount']) / 100; // VNPay gửi đã nhân 100
    const bankCode = vnp_Params['vnp_BankCode'];
    const payDate = vnp_Params['vnp_PayDate'];

    // Extract orderNumber from txnRef (format: ORDERNUMBER_HHMMSS)
    const orderNumber = txnRef.split('_')[0];

    const result = {
        isValid: true,
        code: responseCode,
        transactionNo,
        txnRef,
        orderNumber,
        amount,
        bankCode,
        payDate,
    };

    if (responseCode === '00') {
        result.message = 'Giao dịch thành công';
        result.success = true;
        console.log(`✅ [VNPay] Payment successful for ${orderNumber}, TransNo: ${transactionNo}`);
    } else {
        result.message = getVNPayResponseMessage(responseCode);
        result.success = false;
        console.log(`❌ [VNPay] Payment failed for ${orderNumber}, Code: ${responseCode}`);
    }

    return result;
};

/**
 * Query trạng thái giao dịch từ VNPay
 * @param {string} txnRef - Mã giao dịch
 * @param {string} transDate - Ngày giao dịch (yyyymmddHHMMss)
 * @param {string} ipAddr - IP address
 */
export const queryVNPayTransaction = async (txnRef, transDate, ipAddr) => {
    const config = getConfig();
    const date = new Date();
    const requestId = dateFormat(date, 'HHmmss');
    const createDate = dateFormat(date, 'yyyymmddHHMMss');

    const data = {
        vnp_RequestId: requestId,
        vnp_Version: '2.1.0',
        vnp_Command: 'querydr',
        vnp_TmnCode: config.vnp_TmnCode,
        vnp_TxnRef: txnRef,
        vnp_OrderInfo: `Query for ${txnRef}`,
        vnp_TransactionDate: transDate,
        vnp_CreateDate: createDate,
        vnp_IpAddr: ipAddr,
    };

    // Create signature
    const signData = `${requestId}|${data.vnp_Version}|${data.vnp_Command}|${data.vnp_TmnCode}|${txnRef}|${transDate}|${createDate}|${ipAddr}|${data.vnp_OrderInfo}`;
    const hmac = crypto.createHmac('sha512', config.vnp_HashSecret);
    data.vnp_SecureHash = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    try {
        const response = await fetch(config.vnp_Api, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        return await response.json();
    } catch (error) {
        console.error('❌ [VNPay] Query transaction error:', error);
        throw error;
    }
};

/**
 * Get VNPay response message
 */
const getVNPayResponseMessage = (code) => {
    const messages = {
        '00': 'Giao dịch thành công',
        '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường).',
        '09': 'Giao dịch không thành công do: Thẻ/Tài khoản của khách hàng chưa đăng ký dịch vụ InternetBanking tại ngân hàng.',
        '10': 'Giao dịch không thành công do: Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
        '11': 'Giao dịch không thành công do: Đã hết hạn chờ thanh toán. Xin quý khách vui lòng thực hiện lại giao dịch.',
        '12': 'Giao dịch không thành công do: Thẻ/Tài khoản của khách hàng bị khóa.',
        '13': 'Giao dịch không thành công do Quý khách nhập sai mật khẩu xác thực giao dịch (OTP). Xin quý khách vui lòng thực hiện lại giao dịch.',
        '24': 'Giao dịch không thành công do: Khách hàng hủy giao dịch',
        '51': 'Giao dịch không thành công do: Tài khoản của quý khách không đủ số dư để thực hiện giao dịch.',
        '65': 'Giao dịch không thành công do: Tài khoản của Quý khách đã vượt quá hạn mức giao dịch trong ngày.',
        '75': 'Ngân hàng thanh toán đang bảo trì.',
        '79': 'Giao dịch không thành công do: KH nhập sai mật khẩu thanh toán quá số lần quy định. Xin quý khách vui lòng thực hiện lại giao dịch.',
        '99': 'Lỗi không xác định.',
    };

    return messages[code] || `Lỗi không xác định (${code})`;
};

/**
 * Get list of VNPay supported banks
 */
export const getVNPayBanks = () => {
    return [
        { code: '', name: 'Tự động chọn ngân hàng' },
        { code: 'NCB', name: 'NCB - Ngân hàng Quốc Dân' },
        { code: 'AGRIBANK', name: 'Agribank - Ngân hàng NN&PTNT' },
        { code: 'SCB', name: 'SCB - Ngân hàng TMCP Sài Gòn' },
        { code: 'SACOMBANK', name: 'Sacombank - Ngân hàng TMCP Sài Gòn Thương Tín' },
        { code: 'EXIMBANK', name: 'Eximbank - Ngân hàng TMCP Xuất Nhập Khẩu' },
        { code: 'MSBANK', name: 'MSBank - Ngân hàng TMCP Hàng Hải' },
        { code: 'NAMABANK', name: 'NamABank - Ngân hàng TMCP Nam Á' },
        { code: 'VNMART', name: 'VnMart - Ứng dụng VnMart' },
        { code: 'VIETINBANK', name: 'VietinBank - Ngân hàng Công Thương' },
        { code: 'VIETCOMBANK', name: 'Vietcombank - Ngân hàng Ngoại Thương' },
        { code: 'HDBANK', name: 'HDBank - Ngân hàng TMCP Phát triển TP.HCM' },
        { code: 'DONGABANK', name: 'DongABank - Ngân hàng TMCP Đông Á' },
        { code: 'TPBANK', name: 'TPBank - Ngân hàng TMCP Tiên Phong' },
        { code: 'OJB', name: 'OceanBank - Ngân hàng TMCP Đại Dương' },
        { code: 'BIDV', name: 'BIDV - Ngân hàng Đầu tư và Phát triển' },
        { code: 'TECHCOMBANK', name: 'Techcombank - Ngân hàng TMCP Kỹ Thương' },
        { code: 'VPBANK', name: 'VPBank - Ngân hàng TMCP Việt Nam Thịnh Vượng' },
        { code: 'MBBANK', name: 'MBBank - Ngân hàng Quân đội' },
        { code: 'ACB', name: 'ACB - Ngân hàng TMCP Á Châu' },
        { code: 'OCB', name: 'OCB - Ngân hàng TMCP Phương Đông' },
        { code: 'IVB', name: 'IndovinaBank - Ngân hàng TNHH Indovina' },
        { code: 'VISA', name: 'VISA - Thẻ quốc tế VISA' },
        { code: 'MASTERCARD', name: 'MasterCard - Thẻ quốc tế MasterCard' },
        { code: 'JCB', name: 'JCB - Thẻ quốc tế JCB' },
        { code: 'UPI', name: 'UnionPay - Thẻ quốc tế UnionPay' },
    ];
};

export default {
    createVNPayUrl,
    verifyVNPayCallback,
    queryVNPayTransaction,
    getVNPayBanks,
};
