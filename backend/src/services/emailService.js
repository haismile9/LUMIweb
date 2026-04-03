import nodemailer from 'nodemailer';

// Tạo transporter
const createTransporter = () => {
    const host = process.env.SMTP_HOST || process.env.MAIL_HOST;
    const port = parseInt(process.env.SMTP_PORT || process.env.MAIL_PORT || '587');
    const user = process.env.SMTP_USER || process.env.MAIL_USERNAME;
    const pass = process.env.SMTP_PASS || process.env.MAIL_PASSWORD;

    // Ưu tiên SMTP_SECURE; fallback dựa vào MAIL_ENCRYPTION hoặc port 465
    const secure = process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : ((process.env.MAIL_ENCRYPTION || '').toLowerCase() === 'ssl' || port === 465);

    if (host && user && pass) {
        return nodemailer.createTransport({
            host,
            port,
            secure,
            auth: {
                user,
                pass,
            },
        });
    }
    
    // Development fallback - log to console
    return {
        sendMail: async (options) => {
            console.log('\n📧 EMAIL (Development Mode):');
            console.log('To:', options.to);
            console.log('Subject:', options.subject);
            console.log('Content:', options.text || 'HTML content');
            console.log('HTML:', options.html);
            return { messageId: 'dev-' + Date.now() };
        }
    };
};

// Gửi email
export const sendEmail = async ({ to, subject, text, html }) => {
    try {
        const transporter = createTransporter();
        
        const mailOptions = {
            from: process.env.SMTP_FROM || process.env.MAIL_FROM_ADDRESS || 'LUMI Web <noreply@lumiweb.com>',
            to,
            subject,
            text,
            html: html || text,
        };

        const info = await transporter.sendMail(mailOptions);
        
        console.log('✅ Email sent successfully:', info.messageId);
        return info;
    } catch (error) {
        console.error('❌ Error sending email:', error);
        throw error;
    }
};

// Template: Reset Password Email
export const sendPasswordResetEmail = async (email, resetToken) => {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #1800ad; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
                .content { background: #ffde59; padding: 30px; border-radius: 0 0 5px 5px; }
                .button { display: inline-block; padding: 12px 30px; background: #1800ad; color: #ffffff !important; text-decoration: none !important; font-weight: bold; border-radius: 5px; margin: 20px 0; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🔐 Reset Password</h1>
                </div>
                <div class="content">
                    <p>Xin chào,</p>
                    <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản LUMI Web của mình.</p>
                    <p>Vui lòng nhấn vào nút bên dưới để đặt lại mật khẩu:</p>
                    <p style="text-align: center;">
                        <a href="${resetUrl}" class="button" style="color:#ffffff !important; text-decoration:none !important; font-weight:bold;">Đặt lại mật khẩu</a>
                    </p>
                    <p>Hoặc copy link này vào trình duyệt:</p>
                    <p style="word-break: break-all; background: #fff; padding: 10px; border-radius: 3px;">${resetUrl}</p>
                    <p><strong>Link này sẽ hết hạn sau 1 giờ.</strong></p>
                    <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
                </div>
                <div class="footer">
                    <p>&copy; ${new Date().getFullYear()} LUMI Web. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return sendEmail({
        to: email,
        subject: '🔐 Reset Password - LUMI Web',
        text: `Reset your password: ${resetUrl}\n\nLink expires in 1 hour.`,
        html,
    });
};

// Template: Email Verification
export const sendVerificationEmail = async (email, verificationToken) => {
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
    
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #1800ad; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
                .content { background: #ffde59; padding: 30px; border-radius: 0 0 5px 5px; }
                .button { display: inline-block; padding: 12px 30px; background: #1800ad; color: #ffffff !important; text-decoration: none !important; font-weight: bold; border-radius: 5px; margin: 20px 0; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>✉️ Xác thực Email</h1>
                </div>
                <div class="content">
                    <p>Xin chào,</p>
                    <p>Cảm ơn bạn đã đăng ký tài khoản LUMI Web!</p>
                    <p>Vui lòng xác thực email của bạn bằng cách nhấn vào nút bên dưới:</p>
                    <p style="text-align: center;">
                        <a href="${verificationUrl}" class="button" style="color:#ffffff !important; text-decoration:none !important; font-weight:bold;">Xác thực Email</a>
                    </p>
                    <p>Hoặc copy link này vào trình duyệt:</p>
                    <p style="word-break: break-all; background: #fff; padding: 10px; border-radius: 3px;">${verificationUrl}</p>
                    <p>Nếu bạn không tạo tài khoản này, vui lòng bỏ qua email này.</p>
                </div>
                <div class="footer">
                    <p>&copy; ${new Date().getFullYear()} LUMI Web. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return sendEmail({
        to: email,
        subject: '✉️ Xác thực Email - LUMI Web',
        text: `Verify your email: ${verificationUrl}`,
        html,
    });
};

// Template: Welcome Email
export const sendWelcomeEmail = async (email, name) => {
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #ffde59; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
                .content { background: #1800ad; padding: 30px; border-radius: 0 0 5px 5px; }
                .button { display: inline-block; padding: 12px 30px; background: #1800ad; color: #ffffff !important; text-decoration: none !important; font-weight: bold; border-radius: 5px; margin: 20px 0; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🎉 Chào mừng đến với LUMI!</h1>
                </div>
                <div class="content">
                    <p>Xin chào ${name || 'bạn'},</p>
                    <p>Chào mừng bạn đến với LUMI Web - nền tảng thương mại điện tử hiện đại!</p>
                    <p>Tài khoản của bạn đã được tạo thành công. Bạn có thể bắt đầu mua sắm ngay bây giờ.</p>
                    <p style="text-align: center;">
                        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/shop" class="button" style="color:#ffffff !important; text-decoration:none !important; font-weight:bold;">Bắt đầu mua sắm</a>
                    </p>
                    <p>Nếu bạn có bất kỳ câu hỏi nào, đừng ngại liên hệ với chúng tôi.</p>
                </div>
                <div class="footer">
                    <p>&copy; ${new Date().getFullYear()} LUMI Web. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return sendEmail({
        to: email,
        subject: '🎉 Chào mừng đến với LUMI Web!',
        text: `Chào mừng ${name || 'bạn'} đến với LUMI Web!`,
        html,
    });
};

// Template: Order Confirmation
export const sendOrderConfirmationEmail = async (email, order) => {
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #1800ad; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
                .content { background: #ffde59; padding: 30px; border-radius: 0 0 5px 5px; }
                .order-details { background: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>✅ Đơn hàng đã được xác nhận</h1>
                </div>
                <div class="content">
                    <p>Xin chào,</p>
                    <p>Cảm ơn bạn đã đặt hàng tại LUMI Web!</p>
                    <div class="order-details">
                        <h3>Thông tin đơn hàng</h3>
                        <p><strong>Mã đơn hàng:</strong> ${order.orderNumber}</p>
                        <p><strong>Tổng tiền:</strong> ${order.total.toLocaleString('vi-VN')} ${order.currencyCode}</p>
                        <p><strong>Trạng thái:</strong> ${order.status}</p>
                    </div>
                    <p>Chúng tôi sẽ gửi email cập nhật khi đơn hàng được xử lý và giao.</p>
                </div>
                <div class="footer">
                    <p>&copy; ${new Date().getFullYear()} LUMI Web. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return sendEmail({
        to: email,
        subject: `✅ Đơn hàng ${order.orderNumber} đã được xác nhận`,
        text: `Đơn hàng ${order.orderNumber} đã được xác nhận. Tổng: ${order.total}`,
        html,
    });
};

export default {
    sendEmail,
    sendPasswordResetEmail,
    sendVerificationEmail,
    sendWelcomeEmail,
    sendOrderConfirmationEmail,
};
