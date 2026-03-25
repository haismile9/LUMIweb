/**
 * Environment Configuration Validator
 * Validate tất cả environment variables khi app khởi động
 * Fail fast nếu thiếu config required
 */

import Joi from 'joi';

// ===========================================
// PAYMENT CONFIG SCHEMAS
// ===========================================

const vnpaySchema = Joi.object({
    VNPAY_TMN_CODE: Joi.string().required().description('VNPay Terminal Code'),
    VNPAY_HASH_SECRET: Joi.string().required().min(8).description('VNPay Hash Secret'),
    VNPAY_URL: Joi.string().uri().default('https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'),
    VNPAY_RETURN_URL: Joi.string().uri().required().description('VNPay Return URL'),
    VNPAY_API: Joi.string().uri().default('https://sandbox.vnpayment.vn/merchant_webapi/api/transaction'),
});

const momoSchema = Joi.object({
    MOMO_PARTNER_CODE: Joi.string().required().description('MoMo Partner Code'),
    MOMO_ACCESS_KEY: Joi.string().required().description('MoMo Access Key'),
    MOMO_SECRET_KEY: Joi.string().required().min(8).description('MoMo Secret Key'),
    MOMO_ENDPOINT: Joi.string().uri().default('https://test-payment.momo.vn/v2/gateway/api/create'),
    MOMO_RETURN_URL: Joi.string().uri().required().description('MoMo Return URL'),
    MOMO_IPN_URL: Joi.string().uri().required().description('MoMo IPN URL'),
});

const sepaySchema = Joi.object({
    SEPAY_ENV: Joi.string().valid('sandbox', 'production').default('sandbox'),
    SEPAY_MERCHANT_ID: Joi.string().required().description('SePay Merchant ID'),
    SEPAY_SECRET_KEY: Joi.string().required().min(8).description('SePay Secret Key'),
    SEPAY_WEBHOOK_API_KEY: Joi.string().allow('').description('SePay Webhook API Key (optional)'),
});

// ===========================================
// EMAIL CONFIG SCHEMA
// ===========================================

const emailSchema = Joi.object({
    SMTP_HOST: Joi.string().hostname().description('SMTP Host'),
    SMTP_PORT: Joi.number().port().default(587),
    SMTP_SECURE: Joi.boolean().default(false),
    SMTP_USER: Joi.string().email().description('SMTP User'),
    SMTP_PASS: Joi.string().description('SMTP Password'),
    SMTP_FROM: Joi.string().description('From Email Address'),
});

// ===========================================
// DATABASE & REDIS CONFIG SCHEMA
// ===========================================

const databaseSchema = Joi.object({
    DATABASE_URL: Joi.string().required().description('PostgreSQL Connection URL'),
    REDIS_HOST: Joi.string().hostname().default('localhost'),
    REDIS_PORT: Joi.number().port().default(6379),
    REDIS_PASSWORD: Joi.string().allow('').description('Redis Password'),
});

// ===========================================
// JWT & AUTH CONFIG SCHEMA
// ===========================================

const authSchema = Joi.object({
    JWT_SECRET: Joi.string().required().min(32).description('JWT Secret Key'),
    JWT_EXPIRES_IN: Joi.string().default('7d'),
    ADMIN_SESSION_TTL: Joi.number().default(28800), // 8 hours
});

// ===========================================
// APP CONFIG SCHEMA
// ===========================================

const appSchema = Joi.object({
    NODE_ENV: Joi.string().valid('development', 'staging', 'production').default('development'),
    PORT: Joi.number().port().default(5002),
    FRONTEND_URL: Joi.string().uri().required(),
    CORS_ORIGIN: Joi.string().description('CORS Origins'),
    STORE_NAME: Joi.string().default('LUMI Store'),
});

// ===========================================
// VALIDATION FUNCTIONS
// ===========================================

/**
 * Validate payment config (VNPay/MoMo)
 * Chỉ validate khi payment method được enable
 */
export const validatePaymentConfig = () => {
    const errors = [];

    // Check if VNPay is configured
    if (process.env.VNPAY_TMN_CODE) {
        const vnpayConfig = {
            VNPAY_TMN_CODE: process.env.VNPAY_TMN_CODE,
            VNPAY_HASH_SECRET: process.env.VNPAY_HASH_SECRET,
            VNPAY_URL: process.env.VNPAY_URL,
            VNPAY_RETURN_URL: process.env.VNPAY_RETURN_URL,
            VNPAY_API: process.env.VNPAY_API,
        };

        const { error } = vnpaySchema.validate(vnpayConfig, { abortEarly: false });
        if (error) {
            errors.push(...error.details.map(d => `VNPay: ${d.message}`));
        }
    }

    // Check if MoMo is configured
    if (process.env.MOMO_PARTNER_CODE) {
        const momoConfig = {
            MOMO_PARTNER_CODE: process.env.MOMO_PARTNER_CODE,
            MOMO_ACCESS_KEY: process.env.MOMO_ACCESS_KEY,
            MOMO_SECRET_KEY: process.env.MOMO_SECRET_KEY,
            MOMO_ENDPOINT: process.env.MOMO_ENDPOINT,
            MOMO_RETURN_URL: process.env.MOMO_RETURN_URL,
            MOMO_IPN_URL: process.env.MOMO_IPN_URL,
        };

        const { error } = momoSchema.validate(momoConfig, { abortEarly: false });
        if (error) {
            errors.push(...error.details.map(d => `MoMo: ${d.message}`));
        }
    }

    // Check if SePay is configured
    if (process.env.SEPAY_MERCHANT_ID || process.env.MERCHANT_ID) {
        const sepayConfig = {
            SEPAY_ENV: process.env.SEPAY_ENV,
            SEPAY_MERCHANT_ID: process.env.SEPAY_MERCHANT_ID || process.env.MERCHANT_ID,
            SEPAY_SECRET_KEY: process.env.SEPAY_SECRET_KEY || process.env.SECRET_KEY,
            SEPAY_WEBHOOK_API_KEY: process.env.SEPAY_WEBHOOK_API_KEY || process.env.SEPAY_API_KEY,
        };

        const { error } = sepaySchema.validate(sepayConfig, { abortEarly: false });
        if (error) {
            errors.push(...error.details.map(d => `SePay: ${d.message}`));
        }
    }

    return errors;
};

/**
 * Validate email config
 * Chỉ validate khi SMTP được configure
 */
export const validateEmailConfig = () => {
    if (!process.env.SMTP_HOST) {
        return []; // Email not configured, skip validation
    }

    const emailConfig = {
        SMTP_HOST: process.env.SMTP_HOST,
        SMTP_PORT: process.env.SMTP_PORT,
        SMTP_SECURE: process.env.SMTP_SECURE === 'true',
        SMTP_USER: process.env.SMTP_USER,
        SMTP_PASS: process.env.SMTP_PASS,
        SMTP_FROM: process.env.SMTP_FROM,
    };

    const { error } = emailSchema.validate(emailConfig, { abortEarly: false });
    return error ? error.details.map(d => `Email: ${d.message}`) : [];
};

/**
 * Validate core config (required)
 */
export const validateCoreConfig = () => {
    const errors = [];

    // Database
    const dbConfig = {
        DATABASE_URL: process.env.DATABASE_URL,
        REDIS_HOST: process.env.REDIS_HOST,
        REDIS_PORT: process.env.REDIS_PORT,
        REDIS_PASSWORD: process.env.REDIS_PASSWORD,
    };

    const dbResult = databaseSchema.validate(dbConfig, { abortEarly: false });
    if (dbResult.error) {
        errors.push(...dbResult.error.details.map(d => `Database: ${d.message}`));
    }

    // Auth
    const authConfig = {
        JWT_SECRET: process.env.JWT_SECRET,
        JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
        ADMIN_SESSION_TTL: process.env.ADMIN_SESSION_TTL,
    };

    const authResult = authSchema.validate(authConfig, { abortEarly: false });
    if (authResult.error) {
        errors.push(...authResult.error.details.map(d => `Auth: ${d.message}`));
    }

    // App
    const appConfig = {
        NODE_ENV: process.env.NODE_ENV,
        PORT: process.env.PORT,
        FRONTEND_URL: process.env.FRONTEND_URL,
        CORS_ORIGIN: process.env.CORS_ORIGIN,
        STORE_NAME: process.env.STORE_NAME,
    };

    const appResult = appSchema.validate(appConfig, { abortEarly: false });
    if (appResult.error) {
        errors.push(...appResult.error.details.map(d => `App: ${d.message}`));
    }

    return errors;
};

/**
 * Validate all environment variables
 * Call this function at app startup
 */
export const validateEnv = () => {
    console.log('🔍 Validating environment configuration...');

    const allErrors = [
        ...validateCoreConfig(),
        ...validatePaymentConfig(),
        ...validateEmailConfig(),
    ];

    if (allErrors.length > 0) {
        console.error('\n❌ Environment validation failed:');
        allErrors.forEach(err => console.error(`   • ${err}`));
        console.error('\n📝 Please check your .env file or environment variables.\n');
        
        // Fail fast in production
        if (process.env.NODE_ENV === 'production') {
            process.exit(1);
        } else {
            console.warn('⚠️  Continuing in development mode with missing config...\n');
        }
    } else {
        console.log('✅ Environment configuration validated successfully\n');
    }

    return allErrors;
};

/**
 * Get validated VNPay config
 * Throws error if not configured
 */
export const getVNPayConfig = () => {
    if (!process.env.VNPAY_TMN_CODE) {
        throw new Error('VNPay is not configured. Please set VNPAY_TMN_CODE in environment.');
    }

    return {
        vnp_TmnCode: process.env.VNPAY_TMN_CODE,
        vnp_HashSecret: process.env.VNPAY_HASH_SECRET,
        vnp_Url: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
        vnp_ReturnUrl: process.env.VNPAY_RETURN_URL,
        vnp_Api: process.env.VNPAY_API || 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
    };
};

/**
 * Get validated MoMo config
 * Throws error if not configured
 */
export const getMoMoConfig = () => {
    if (!process.env.MOMO_PARTNER_CODE) {
        throw new Error('MoMo is not configured. Please set MOMO_PARTNER_CODE in environment.');
    }

    return {
        partnerCode: process.env.MOMO_PARTNER_CODE,
        accessKey: process.env.MOMO_ACCESS_KEY,
        secretKey: process.env.MOMO_SECRET_KEY,
        endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
        returnUrl: process.env.MOMO_RETURN_URL,
        ipnUrl: process.env.MOMO_IPN_URL,
    };
};

/**
 * Get validated SePay config
 * Throws error if not configured
 */
export const getSePayConfig = () => {
    const merchantId = process.env.SEPAY_MERCHANT_ID || process.env.MERCHANT_ID;
    const secretKey = process.env.SEPAY_SECRET_KEY || process.env.SECRET_KEY;

    if (!merchantId || !secretKey) {
        throw new Error('SePay is not configured. Please set SEPAY_MERCHANT_ID and SEPAY_SECRET_KEY in environment.');
    }

    return {
        env: process.env.SEPAY_ENV === 'production' ? 'production' : 'sandbox',
        merchantId,
        secretKey,
        webhookApiKey: process.env.SEPAY_WEBHOOK_API_KEY || process.env.SEPAY_API_KEY || null,
    };
};

/**
 * Check if payment method is available
 */
export const isPaymentMethodAvailable = (method) => {
    switch (method.toUpperCase()) {
        case 'VNPAY':
            return !!process.env.VNPAY_TMN_CODE && !!process.env.VNPAY_HASH_SECRET;
        case 'MOMO':
            return !!process.env.MOMO_PARTNER_CODE && !!process.env.MOMO_SECRET_KEY;
        case 'SEPAY':
            return !!(process.env.SEPAY_MERCHANT_ID || process.env.MERCHANT_ID) && !!(process.env.SEPAY_SECRET_KEY || process.env.SECRET_KEY);
        case 'COD':
        case 'BANK_TRANSFER':
            return true;
        default:
            return false;
    }
};

/**
 * Sanitize sensitive data for logging
 */
export const sanitizeForLog = (data) => {
    const sensitiveKeys = [
        'password', 'secret', 'token', 'key', 'hash', 'auth',
        'vnp_SecureHash', 'signature', 'accessKey', 'secretKey',
        'VNPAY_HASH_SECRET', 'MOMO_SECRET_KEY', 'JWT_SECRET',
    ];

    if (typeof data !== 'object' || data === null) {
        return data;
    }

    const sanitized = { ...data };

    for (const key of Object.keys(sanitized)) {
        const lowerKey = key.toLowerCase();
        if (sensitiveKeys.some(sk => lowerKey.includes(sk.toLowerCase()))) {
            sanitized[key] = '***REDACTED***';
        } else if (typeof sanitized[key] === 'object') {
            sanitized[key] = sanitizeForLog(sanitized[key]);
        }
    }

    return sanitized;
};

export default {
    validateEnv,
    validateCoreConfig,
    validatePaymentConfig,
    validateEmailConfig,
    getVNPayConfig,
    getMoMoConfig,
    isPaymentMethodAvailable,
    sanitizeForLog,
};
