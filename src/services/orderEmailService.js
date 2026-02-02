/**
 * Order Email Service
 * Gửi email xác nhận, cập nhật trạng thái đơn hàng
 */

import nodemailer from 'nodemailer';

// Khởi tạo transporter (có thể sử dụng SMTP hoặc SendGrid, Mailgun, etc.)
const createTransporter = () => {
    // Kiểm tra environment variables
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
        console.warn('⚠️ [OrderEmailService] SMTP not configured, emails will be logged to console');
        return null;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

// Format currency VND
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
    }).format(amount);
};

// Format date
const formatDate = (date) => {
    return new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'full',
        timeStyle: 'short',
    }).format(new Date(date));
};

/**
 * Generate order items HTML table
 */
const generateItemsTable = (items) => {
    const rows = items.map(item => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">
                ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.title}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;">` : ''}
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">
                <strong>${item.title}</strong><br>
                <small style="color: #666;">${item.variantTitle || ''}</small><br>
                <small style="color: #888;">SKU: ${item.sku || 'N/A'}</small>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">
                ${item.quantity}
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">
                ${formatCurrency(item.price)}
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">
                <strong>${formatCurrency(item.total)}</strong>
            </td>
        </tr>
    `).join('');

    return `
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
                <tr style="background-color: #f8f9fa;">
                    <th style="padding: 12px; text-align: left; width: 80px;">Ảnh</th>
                    <th style="padding: 12px; text-align: left;">Sản phẩm</th>
                    <th style="padding: 12px; text-align: center;">SL</th>
                    <th style="padding: 12px; text-align: right;">Đơn giá</th>
                    <th style="padding: 12px; text-align: right;">Thành tiền</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
    `;
};

/**
 * Generate order summary HTML
 */
const generateOrderSummary = (order) => {
    return `
        <table style="width: 100%; max-width: 300px; margin-left: auto;">
            <tr>
                <td style="padding: 8px 0;">Tạm tính:</td>
                <td style="padding: 8px 0; text-align: right;">${formatCurrency(order.subtotal)}</td>
            </tr>
            <tr>
                <td style="padding: 8px 0;">Phí vận chuyển:</td>
                <td style="padding: 8px 0; text-align: right;">${formatCurrency(order.shippingCost)}</td>
            </tr>
            ${order.discount > 0 ? `
            <tr>
                <td style="padding: 8px 0; color: #16a34a;">Giảm giá${order.discountCode ? ` (${order.discountCode})` : ''}:</td>
                <td style="padding: 8px 0; text-align: right; color: #16a34a;">-${formatCurrency(order.discount)}</td>
            </tr>
            ` : ''}
            ${order.tax > 0 ? `
            <tr>
                <td style="padding: 8px 0;">Thuế:</td>
                <td style="padding: 8px 0; text-align: right;">${formatCurrency(order.tax)}</td>
            </tr>
            ` : ''}
            <tr style="border-top: 2px solid #333;">
                <td style="padding: 12px 0; font-size: 18px;"><strong>Tổng cộng:</strong></td>
                <td style="padding: 12px 0; text-align: right; font-size: 18px; color: #dc2626;"><strong>${formatCurrency(order.total)}</strong></td>
            </tr>
        </table>
    `;
};

/**
 * Generate address HTML
 */
const generateAddressHTML = (address, title) => {
    if (!address) return '';
    
    return `
        <div style="background-color: #f8f9fa; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
            <h4 style="margin: 0 0 12px 0; color: #333;">${title}</h4>
            <p style="margin: 0; line-height: 1.6;">
                <strong>${address.fullName}</strong><br>
                ${address.phone ? `${address.phone}<br>` : ''}
                ${address.street}<br>
                ${address.ward ? `${address.ward}, ` : ''}${address.district ? `${address.district}, ` : ''}${address.city}<br>
                ${address.country || 'Việt Nam'}
            </p>
        </div>
    `;
};

/**
 * Base email template
 */
const baseTemplate = (content, order) => {
    const storeName = process.env.STORE_NAME || 'LUMI Store';
    const storeUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Đơn hàng ${order.orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px;">${storeName}</h1>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 30px;">
                            ${content}
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #eee;">
                            <p style="margin: 0 0 10px 0; color: #666;">
                                Cảm ơn bạn đã mua hàng tại ${storeName}!
                            </p>
                            <p style="margin: 0; color: #888; font-size: 12px;">
                                <a href="${storeUrl}" style="color: #667eea; text-decoration: none;">Truy cập website</a> |
                                <a href="${storeUrl}/orders/${order.orderNumber}" style="color: #667eea; text-decoration: none;">Theo dõi đơn hàng</a>
                            </p>
                            <p style="margin: 10px 0 0 0; color: #aaa; font-size: 11px;">
                                Email này được gửi tự động, vui lòng không trả lời.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
};

/**
 * Gửi email xác nhận đơn hàng
 */
export const sendOrderConfirmationEmail = async (order) => {
    try {
        const transporter = createTransporter();
        
        const content = `
            <h2 style="color: #16a34a; margin: 0 0 20px 0;">✓ Đặt hàng thành công!</h2>
            
            <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                Xin chào <strong>${order.shippingAddress?.fullName || order.email}</strong>,
            </p>
            
            <p style="color: #666; line-height: 1.6;">
                Cảm ơn bạn đã đặt hàng! Đơn hàng của bạn đã được tiếp nhận và đang được xử lý.
            </p>
            
            <div style="background-color: #f0f9ff; padding: 16px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0;">
                    <strong>Mã đơn hàng:</strong> 
                    <span style="font-size: 18px; color: #667eea;">${order.orderNumber}</span>
                </p>
                <p style="margin: 8px 0 0 0; color: #666;">
                    <strong>Ngày đặt:</strong> ${formatDate(order.createdAt)}
                </p>
            </div>
            
            <h3 style="color: #333; margin: 24px 0 12px 0;">Chi tiết đơn hàng</h3>
            ${generateItemsTable(order.items)}
            
            ${generateOrderSummary(order)}
            
            <div style="display: flex; gap: 20px; margin-top: 24px;">
                ${generateAddressHTML(order.shippingAddress, '📍 Địa chỉ giao hàng')}
            </div>
            
            <div style="margin-top: 24px; padding: 16px; background-color: #fef3c7; border-radius: 8px;">
                <p style="margin: 0; color: #92400e;">
                    <strong>💡 Phương thức thanh toán:</strong> ${order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : order.paymentMethod}<br>
                    ${order.shippingMethodName ? `<strong>🚚 Vận chuyển:</strong> ${order.shippingMethodName}` : ''}
                </p>
            </div>
        `;

        const mailOptions = {
            from: `"${process.env.STORE_NAME || 'LUMI Store'}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
            to: order.email,
            subject: `[${order.orderNumber}] Xác nhận đơn hàng - Cảm ơn bạn đã mua hàng!`,
            html: baseTemplate(content, order),
        };

        if (transporter) {
            await transporter.sendMail(mailOptions);
            console.log(`✅ [OrderEmailService] Confirmation email sent to ${order.email}`);
        } else {
            console.log(`📧 [OrderEmailService] (DEV) Order confirmation email for ${order.orderNumber}:`);
            console.log(`   To: ${order.email}`);
            console.log(`   Subject: ${mailOptions.subject}`);
        }

        return { success: true };
    } catch (error) {
        console.error('❌ [OrderEmailService] Failed to send confirmation email:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Gửi email cập nhật trạng thái đơn hàng
 */
export const sendOrderStatusUpdateEmail = async (order, newStatus, oldStatus) => {
    try {
        const transporter = createTransporter();
        
        const statusMessages = {
            CONFIRMED: {
                icon: '✓',
                color: '#16a34a',
                title: 'Đơn hàng đã được xác nhận',
                message: 'Đơn hàng của bạn đã được xác nhận và đang được chuẩn bị.',
            },
            PROCESSING: {
                icon: '⚙️',
                color: '#2563eb',
                title: 'Đơn hàng đang được xử lý',
                message: 'Chúng tôi đang đóng gói và chuẩn bị giao hàng cho bạn.',
            },
            SHIPPED: {
                icon: '🚚',
                color: '#7c3aed',
                title: 'Đơn hàng đã được giao cho đơn vị vận chuyển',
                message: `Đơn hàng của bạn đang trên đường giao đến.${order.trackingNumber ? ` Mã vận đơn: <strong>${order.trackingNumber}</strong>` : ''}`,
            },
            DELIVERED: {
                icon: '🎉',
                color: '#16a34a',
                title: 'Đơn hàng đã được giao thành công',
                message: 'Cảm ơn bạn đã mua hàng! Hy vọng bạn hài lòng với sản phẩm.',
            },
            CANCELLED: {
                icon: '❌',
                color: '#dc2626',
                title: 'Đơn hàng đã bị hủy',
                message: 'Đơn hàng của bạn đã được hủy theo yêu cầu.',
            },
            REFUNDED: {
                icon: '💰',
                color: '#f59e0b',
                title: 'Đơn hàng đã được hoàn tiền',
                message: 'Số tiền đã được hoàn trả vào phương thức thanh toán của bạn.',
            },
        };

        const statusInfo = statusMessages[newStatus] || {
            icon: 'ℹ️',
            color: '#6b7280',
            title: `Trạng thái đơn hàng: ${newStatus}`,
            message: 'Trạng thái đơn hàng của bạn đã được cập nhật.',
        };

        const content = `
            <h2 style="color: ${statusInfo.color}; margin: 0 0 20px 0;">${statusInfo.icon} ${statusInfo.title}</h2>
            
            <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                Xin chào <strong>${order.shippingAddress?.fullName || order.email}</strong>,
            </p>
            
            <p style="color: #666; line-height: 1.6;">
                ${statusInfo.message}
            </p>
            
            <div style="background-color: #f0f9ff; padding: 16px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0;">
                    <strong>Mã đơn hàng:</strong> 
                    <span style="font-size: 18px; color: #667eea;">${order.orderNumber}</span>
                </p>
                <p style="margin: 8px 0 0 0;">
                    <strong>Trạng thái:</strong> 
                    <span style="color: ${statusInfo.color}; font-weight: bold;">${statusInfo.title}</span>
                </p>
                ${order.trackingNumber ? `
                <p style="margin: 8px 0 0 0;">
                    <strong>Mã vận đơn:</strong> ${order.trackingNumber}
                    ${order.trackingUrl ? `<br><a href="${order.trackingUrl}" style="color: #667eea;">Theo dõi vận chuyển →</a>` : ''}
                </p>
                ` : ''}
            </div>
            
            <p style="color: #666;">
                <strong>Tổng giá trị:</strong> ${formatCurrency(order.total)}
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/orders/${order.orderNumber}" 
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold;">
                    Xem chi tiết đơn hàng
                </a>
            </div>
        `;

        const mailOptions = {
            from: `"${process.env.STORE_NAME || 'LUMI Store'}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
            to: order.email,
            subject: `[${order.orderNumber}] ${statusInfo.title}`,
            html: baseTemplate(content, order),
        };

        if (transporter) {
            await transporter.sendMail(mailOptions);
            console.log(`✅ [OrderEmailService] Status update email sent to ${order.email}`);
        } else {
            console.log(`📧 [OrderEmailService] (DEV) Status update email for ${order.orderNumber}:`);
            console.log(`   To: ${order.email}`);
            console.log(`   Subject: ${mailOptions.subject}`);
            console.log(`   Status: ${oldStatus} → ${newStatus}`);
        }

        return { success: true };
    } catch (error) {
        console.error('❌ [OrderEmailService] Failed to send status update email:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Gửi email thông báo tracking (khi có mã vận đơn)
 */
export const sendTrackingUpdateEmail = async (order) => {
    try {
        const transporter = createTransporter();
        
        const content = `
            <h2 style="color: #7c3aed; margin: 0 0 20px 0;">🚚 Đơn hàng đang được vận chuyển!</h2>
            
            <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                Xin chào <strong>${order.shippingAddress?.fullName || order.email}</strong>,
            </p>
            
            <p style="color: #666; line-height: 1.6;">
                Đơn hàng của bạn đã được bàn giao cho đơn vị vận chuyển và đang trên đường đến với bạn.
            </p>
            
            <div style="background-color: #f3e8ff; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
                <p style="margin: 0 0 8px 0; color: #666;">Mã vận đơn</p>
                <p style="margin: 0; font-size: 24px; font-weight: bold; color: #7c3aed; letter-spacing: 2px;">
                    ${order.trackingNumber}
                </p>
                ${order.trackingCompany ? `<p style="margin: 8px 0 0 0; color: #666;">Đơn vị vận chuyển: ${order.trackingCompany}</p>` : ''}
            </div>
            
            ${order.trackingUrl ? `
            <div style="text-align: center; margin: 30px 0;">
                <a href="${order.trackingUrl}" 
                   style="display: inline-block; background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%); 
                          color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold;">
                    Theo dõi vận chuyển →
                </a>
            </div>
            ` : ''}
            
            <div style="background-color: #f0f9ff; padding: 16px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0;">
                    <strong>Mã đơn hàng:</strong> ${order.orderNumber}<br>
                    <strong>Tổng giá trị:</strong> ${formatCurrency(order.total)}
                </p>
            </div>
            
            ${generateAddressHTML(order.shippingAddress, '📍 Địa chỉ giao hàng')}
        `;

        const mailOptions = {
            from: `"${process.env.STORE_NAME || 'LUMI Store'}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
            to: order.email,
            subject: `[${order.orderNumber}] Đơn hàng đang được vận chuyển - Mã vận đơn: ${order.trackingNumber}`,
            html: baseTemplate(content, order),
        };

        if (transporter) {
            await transporter.sendMail(mailOptions);
            console.log(`✅ [OrderEmailService] Tracking email sent to ${order.email}`);
        } else {
            console.log(`📧 [OrderEmailService] (DEV) Tracking email for ${order.orderNumber}:`);
            console.log(`   To: ${order.email}`);
            console.log(`   Subject: ${mailOptions.subject}`);
            console.log(`   Tracking: ${order.trackingNumber}`);
        }

        return { success: true };
    } catch (error) {
        console.error('❌ [OrderEmailService] Failed to send tracking email:', error);
        return { success: false, error: error.message };
    }
};

export default {
    sendOrderConfirmationEmail,
    sendOrderStatusUpdateEmail,
    sendTrackingUpdateEmail,
};
