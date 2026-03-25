/**
 * SePay Payment Service
 * Tich hop thanh toan SePay
 */

import { SePayPgClient } from 'sepay-pg-node';
import prisma from '../../config/db.js';
import { sendOrderConfirmationEmail } from '../orderEmailService.js';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const getSePayConfig = () => {
	const merchantId = process.env.SEPAY_MERCHANT_ID || process.env.MERCHANT_ID;
	const secretKey = process.env.SEPAY_SECRET_KEY || process.env.SECRET_KEY;

	if (!merchantId || !secretKey) {
		throw new Error('SePay is not configured. Please set SEPAY_MERCHANT_ID and SEPAY_SECRET_KEY.');
	}

	return {
		env: process.env.SEPAY_ENV === 'production' ? 'production' : 'sandbox',
		merchant_id: merchantId,
		secret_key: secretKey,
	};
};

const getSePayClient = () => {
	const config = getSePayConfig();
	return new SePayPgClient(config);
};

const extractOrderNumber = (payload = {}) => {
	const candidates = [
		payload.order_invoice_number,
		payload.orderNumber,
		payload.code,
		payload.content,
		payload.description,
		payload.referenceCode,
	].filter(Boolean);

	const orderRegex = /ORD-\d{4}-\d+/i;

	for (const candidate of candidates) {
		const match = String(candidate).match(orderRegex);
		if (match) {
			return match[0].toUpperCase();
		}
	}

	return null;
};

const isWebhookAuthorized = (req) => {
	const expectedApiKey = process.env.SEPAY_WEBHOOK_API_KEY || process.env.SEPAY_API_KEY;

	if (!expectedApiKey) {
		return true;
	}

	const apiKeyHeader = req.headers['x-api-key'] || req.headers['apikey'];
	const authHeader = req.headers.authorization || '';
	const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

	return apiKeyHeader === expectedApiKey || bearerToken === expectedApiKey;
};

/**
 * Tao payment fields cho SePay va tra ve de frontend submit form dong
 */
const createPayment = async (order, req, additionalParams = {}) => {
	const client = getSePayClient();
	const amount = Math.round(parseFloat(order.total));

	const successUrl = `${FRONTEND_URL}/checkout/result?status=success&method=sepay&orderNumber=${order.orderNumber}`;
	const errorUrl = `${FRONTEND_URL}/checkout/result?status=error&method=sepay&orderNumber=${order.orderNumber}`;
	const cancelUrl = `${FRONTEND_URL}/checkout/result?status=cancel&method=sepay&orderNumber=${order.orderNumber}`;

	const fields = client.checkout.initOneTimePaymentFields({
		operation: 'PURCHASE',
		payment_method: additionalParams.paymentMethod || 'BANK_TRANSFER',
		order_invoice_number: order.orderNumber,
		order_amount: amount,
		currency: 'VND',
		order_description: additionalParams.orderDescription || `Thanh toan don hang ${order.orderNumber}`,
		customer_id: additionalParams.customerId || order.userId || undefined,
		success_url: successUrl,
		error_url: errorUrl,
		cancel_url: cancelUrl,
		custom_data: additionalParams.customData || JSON.stringify({ orderId: order.id, orderNumber: order.orderNumber }),
	});

	await prisma.order.update({
		where: { id: order.id },
		data: {
			paymentMethod: 'SEPAY',
			paymentData: {
				method: 'SEPAY',
				checkoutVersion: 'v1',
				createdAt: new Date().toISOString(),
				fieldsPreview: {
					order_invoice_number: fields.order_invoice_number,
					order_amount: fields.order_amount,
					payment_method: fields.payment_method,
				},
			},
		},
	});

	return {
		success: true,
		checkoutURL: client.checkout.initCheckoutUrl(),
		fields,
	};
};

/**
 * SePay khong can return URL handler theo flow webhook.
 * Van ho tro fallback redirect de frontend co thong diep ro rang.
 */
const handleReturn = async (req, res) => {
	return res.redirect(`${FRONTEND_URL}/checkout/result?status=processing&method=sepay`);
};

/**
 * Xu ly webhook tu SePay
 * SePay yeu cau response thanh cong theo format {"success": true}
 */
const handleWebhook = async (req, res) => {
	if (!isWebhookAuthorized(req)) {
		return res.status(401).json({ success: false, message: 'Unauthorized webhook' });
	}

	const payload = req.body || {};

	try {
		if (payload.transferType && payload.transferType !== 'in') {
			return res.status(200).json({ success: true });
		}

		const orderNumber = extractOrderNumber(payload);
		if (!orderNumber) {
			console.warn('SePay webhook: could not detect order number from payload');
			return res.status(200).json({ success: true });
		}

		const order = await prisma.order.findUnique({
			where: { orderNumber },
			include: {
				items: true,
				shippingAddress: true,
			},
		});

		if (!order) {
			console.warn(`SePay webhook: order not found for ${orderNumber}`);
			return res.status(200).json({ success: true });
		}

		if (order.paymentStatus === 'PAID') {
			return res.status(200).json({ success: true });
		}

		const transferAmount = Number(payload.transferAmount || 0);
		const orderAmount = Math.round(parseFloat(order.total));

		if (transferAmount > 0 && transferAmount < orderAmount) {
			console.warn(`SePay webhook: amount mismatch for ${orderNumber}. transfer=${transferAmount}, order=${orderAmount}`);
			return res.status(200).json({ success: true });
		}

		const updatedOrder = await prisma.order.update({
			where: { id: order.id },
			data: {
				paymentStatus: 'PAID',
				paidAt: new Date(),
				transactionId: payload.referenceCode || payload.id?.toString() || null,
				status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
				paymentData: {
					method: 'SEPAY',
					transferType: payload.transferType || 'in',
					transferAmount,
					gateway: payload.gateway,
					accountNumber: payload.accountNumber,
					transactionDate: payload.transactionDate,
					referenceCode: payload.referenceCode,
					rawPayload: payload,
					verifiedAt: new Date().toISOString(),
				},
			},
			include: {
				items: true,
				shippingAddress: true,
			},
		});

		sendOrderConfirmationEmail(updatedOrder).catch((err) => {
			console.error('Failed to send confirmation email:', err);
		});

		return res.status(200).json({ success: true });
	} catch (error) {
		console.error('SePay webhook error:', error);
		return res.status(200).json({ success: true });
	}
};

export default {
	createPayment,
	handleReturn,
	handleWebhook,
};
