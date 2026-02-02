import prisma from "../config/db.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendPasswordResetEmail, sendVerificationEmail, sendWelcomeEmail } from "../services/emailService.js";
import { 
    createAdminSession, 
    revokeAdminSession, 
    revokeAllAdminSessions,
    getAdminSessions 
} from "../services/adminSessionService.js";

const generateToken = (userId) => {
    return jwt.sign(
        { id: userId }, 
        process.env.JWT_SECRET, 
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}

const generateResetToken = () => {
    return crypto.randomBytes(32).toString('hex');
}

export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        // Validation
        if (!email || !password) {
            return res.status(400).json({ 
                message: 'Vui lòng cung cấp email và password' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                message: 'Password phải có ít nhất 6 ký tự' 
            });
        }

        // Kiểm tra email đã tồn tại chưa
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({ 
                message: 'Email đã được sử dụng' 
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Tạo user mới với Prisma
        const user = await prisma.user.create({
            data: {
                email,
                name: name || null,
                password: hashedPassword,
                role: 'CUSTOMER',
                status: 'ACTIVE'
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                status: true,
                createdAt: true,
            }
        });

        // Tạo token
        const token = generateToken(user.id);

        // Lưu session vào database
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

        await prisma.session.create({
            data: {
                userId: user.id,
                token,
                expiresAt,
                userAgent,
                ipAddress
            }
        });

        res.status(201).json({
            message: 'Đăng ký thành công',
            token,
            user
        });
    } catch (error) {
        console.error('Lỗi khi đăng ký người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Đăng nhập
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        console.log('🔐 Login attempt for email:', email);
        
        // Kiểm tra dữ liệu đầu vào
        if (!email || !password) {
            return res.status(400).json({ 
                message: 'Vui lòng điền email và password' 
            });
        }

        // Tìm user theo email với Prisma
        const user = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                password: true,
                role: true,
                status: true,
            }
        });

        if (!user) {
            console.log('❌ User not found:', email);
            return res.status(401).json({ 
                message: 'Email hoặc password không đúng' 
            });
        }


        // Kiểm tra status
        if (user.status === 'INACTIVE') {
            return res.status(403).json({ 
                message: 'Tài khoản đã bị vô hiệu hóa' 
            });
        }

        if (user.status === 'SUSPENDED') {
            return res.status(403).json({ 
                message: 'Tài khoản đã bị tạm khóa' 
            });
        }

        // So sánh password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                message: 'Email hoặc password không đúng' 
            });
        }

        // Tạo token
        const token = generateToken(user.id);

        // Lưu session vào database
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

        await prisma.session.create({
            data: {
                userId: user.id,
                token,
                expiresAt,
                userAgent,
                ipAddress
            }
        });

        // Loại bỏ password khỏi response
        const { password: _, ...userWithoutPassword } = user;

        console.log('✅ Login successful for user:', userWithoutPassword.email, 'with role:', userWithoutPassword.role);

        res.status(200).json({
            message: 'Đăng nhập thành công',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Lỗi khi đăng nhập người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Lấy thông tin user hiện tại (yêu cầu đã đăng nhập)
export const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                name: true,
                phone: true,
                avatar: true,
                role: true,
                status: true,
                emailVerified: true,
                createdAt: true,
                updatedAt: true,
            }
        });

        if (!user) {
            return res.status(404).json({ 
                message: 'Không tìm thấy user' 
            });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error('Lỗi khi lấy thông tin user:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// LOGOUT - POST /api/auth/logout
export const logout = async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        
        if (token) {
            // Delete session from database if using session management
            await prisma.session.deleteMany({
                where: { 
                    userId: req.user.id,
                    token 
                }
            });
        }

        res.status(200).json({
            message: 'Đăng xuất thành công'
        });
    } catch (error) {
        console.error('Lỗi khi đăng xuất:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// FORGOT PASSWORD - POST /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ 
                message: 'Vui lòng cung cấp email' 
            });
        }

        const user = await prisma.user.findUnique({
            where: { email }
        });

        // Luôn trả về success để không lộ thông tin user tồn tại hay không
        if (!user) {
            return res.status(200).json({
                message: 'Nếu email tồn tại, chúng tôi đã gửi link reset password'
            });
        }

        // Tạo reset token
        const resetToken = generateResetToken();
        const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

        // Lưu reset token vào database
        await prisma.user.update({
            where: { id: user.id },
            data: {
                resetToken,
                resetTokenExpiry
            }
        });

        // Gửi email với reset link
        try {
            await sendPasswordResetEmail(email, resetToken);
        } catch (emailError) {
            console.error('Lỗi khi gửi email:', emailError);
            // Vẫn tiếp tục ngay cả khi email fail
        }

        console.log(`Reset token for ${email}: ${resetToken}`);

        res.status(200).json({
            message: 'Nếu email tồn tại, chúng tôi đã gửi link reset password',
            // Development only - remove in production
            ...(process.env.NODE_ENV === 'development' && { resetToken })
        });
    } catch (error) {
        console.error('Lỗi khi xử lý forgot password:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// RESET PASSWORD - POST /api/auth/reset-password
export const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ 
                message: 'Token và password mới là bắt buộc' 
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ 
                message: 'Password phải có ít nhất 6 ký tự' 
            });
        }

        // Tìm user với reset token hợp lệ
        const user = await prisma.user.findFirst({
            where: {
                resetToken: token,
                resetTokenExpiry: { gte: new Date() }
            }
        });

        if (!user) {
            return res.status(400).json({ 
                message: 'Token không hợp lệ hoặc đã hết hạn' 
            });
        }

        // Hash password mới
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Cập nhật password và xóa reset token
        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetTokenExpiry: null
            }
        });

        res.status(200).json({
            message: 'Password đã được cập nhật thành công'
        });
    } catch (error) {
        console.error('Lỗi khi reset password:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// VERIFY EMAIL - POST /api/auth/verify-email
export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({ 
                message: 'Token là bắt buộc' 
            });
        }

        // Tìm user với verification token
        const user = await prisma.user.findFirst({
            where: {
                emailVerificationToken: token
            }
        });

        if (!user) {
            return res.status(400).json({ 
                message: 'Token không hợp lệ' 
            });
        }

        // Cập nhật emailVerified
        await prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerified: new Date(),
                emailVerificationToken: null
            }
        });

        res.status(200).json({
            message: 'Email đã được xác thực thành công'
        });
    } catch (error) {
        console.error('Lỗi khi verify email:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// RESEND VERIFICATION EMAIL - POST /api/auth/resend-verification
export const resendVerification = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).json({ 
                message: 'Không tìm thấy user' 
            });
        }

        if (user.emailVerified) {
            return res.status(400).json({ 
                message: 'Email đã được xác thực' 
            });
        }

        // Tạo verification token mới
        const verificationToken = generateResetToken();

        // Lưu token
        await prisma.user.update({
            where: { id: userId },
            data: {
                emailVerificationToken: verificationToken
            }
        });

        // Gửi email
        try {
            await sendVerificationEmail(user.email, verificationToken);
        } catch (emailError) {
            console.error('Lỗi khi gửi email:', emailError);
        }

        console.log(`Verification token for ${user.email}: ${verificationToken}`);

        res.status(200).json({
            message: 'Email xác thực đã được gửi lại',
            // Development only
            ...(process.env.NODE_ENV === 'development' && { verificationToken })
        });
    } catch (error) {
        console.error('Lỗi khi gửi lại email xác thực:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// REFRESH TOKEN - POST /api/auth/refresh
export const refreshToken = async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ 
                message: 'Refresh token là bắt buộc' 
            });
        }

        // Verify refresh token
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);

        const user = await prisma.user.findUnique({
            where: { id: decoded.id }
        });

        if (!user || user.status !== 'ACTIVE') {
            return res.status(401).json({ 
                message: 'Token không hợp lệ' 
            });
        }

        // Tạo access token mới
        const newToken = generateToken(user.id);

        res.status(200).json({
            token: newToken
        });
    } catch (error) {
        console.error('Lỗi khi refresh token:', error);
        res.status(401).json({ 
            message: 'Token không hợp lệ hoặc đã hết hạn'
        });
    }
};

// GET SESSIONS - GET /api/auth/sessions
export const getSessions = async (req, res) => {
    try {
        const sessions = await prisma.session.findMany({
            where: { 
                userId: req.user.id,
                expiresAt: { gte: new Date() }
            },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                userAgent: true,
                ipAddress: true,
                createdAt: true,
                expiresAt: true
            }
        });

        res.status(200).json({
            data: sessions
        });
    } catch (error) {
        console.error('Lỗi khi lấy sessions:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};
// UPDATE PROFILE - PUT /api/auth/profile
export const updateProfile = async (req, res) => {
    try {
        const { name, email, phone } = req.body;
        const userId = req.user.id;

        // Kiểm tra nếu email mới đã tồn tại (ngoại trừ user hiện tại)
        if (email && email !== req.user.email) {
            const existingUser = await prisma.user.findUnique({
                where: { email }
            });

            if (existingUser) {
                return res.status(409).json({ 
                    message: 'Email đã được sử dụng' 
                });
            }
        }

        // Update user
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                name: name || req.user.name,
                email: email || req.user.email,
                phone: phone !== undefined ? phone : req.user.phone,
            },
            select: {
                id: true,
                email: true,
                name: true,
                phone: true,
                role: true,
                status: true,
                emailVerified: true,
            }
        });

        res.status(200).json({
            message: 'Cập nhật thông tin thành công',
            user: updatedUser
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật profile:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// CHANGE PASSWORD - PUT /api/auth/change-password
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        // Validation
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ 
                message: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới' 
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ 
                message: 'Mật khẩu mới phải có ít nhất 6 ký tự' 
            });
        }

        // Lấy user với password
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        // Kiểm tra current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ 
                message: 'Mật khẩu hiện tại không đúng' 
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        await prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword }
        });

        res.status(200).json({
            message: 'Đổi mật khẩu thành công'
        });
    } catch (error) {
        console.error('Lỗi khi đổi mật khẩu:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};
// REVOKE SESSION - DELETE /api/auth/sessions/:id
export const revokeSession = async (req, res) => {
    try {
        const { id } = req.params;

        const session = await prisma.session.findFirst({
            where: { 
                id,
                userId: req.user.id 
            }
        });

        if (!session) {
            return res.status(404).json({ 
                message: 'Không tìm thấy session' 
            });
        }

        await prisma.session.delete({
            where: { id }
        });

        res.status(200).json({
            message: 'Session đã được thu hồi'
        });
    } catch (error) {
        console.error('Lỗi khi revoke session:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ============================================================================
// ADMIN AUTH - Redis Session (Bảo mật cao)
// ============================================================================

// ADMIN LOGIN - POST /api/auth/admin/login
export const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        console.log('🔐 Admin login attempt for email:', email);
        
        // Kiểm tra dữ liệu đầu vào
        if (!email || !password) {
            return res.status(400).json({ 
                message: 'Vui lòng điền email và password' 
            });
        }

        // Tìm user theo email
        const user = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                password: true,
                role: true,
                status: true,
            }
        });

        if (!user) {
            console.log('❌ Admin user not found:', email);
            return res.status(401).json({ 
                message: 'Email hoặc password không đúng' 
            });
        }

        // Kiểm tra có phải Admin không
        if (user.role !== 'ADMIN') {
            console.log('❌ User is not admin:', email);
            return res.status(403).json({ 
                message: 'Chỉ Admin mới có thể đăng nhập' 
            });
        }

        // Kiểm tra status
        if (user.status !== 'ACTIVE') {
            return res.status(403).json({ 
                message: 'Tài khoản đã bị vô hiệu hóa hoặc tạm khóa' 
            });
        }

        // So sánh password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                message: 'Email hoặc password không đúng' 
            });
        }

        // Tạo session trong Redis
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
        
        const sessionToken = await createAdminSession(user, {
            userAgent,
            ipAddress,
        });

        // Loại bỏ password khỏi response
        const { password: _, ...userWithoutPassword } = user;

        console.log('✅ Admin login successful for:', userWithoutPassword.email);

        res.status(200).json({
            message: 'Đăng nhập Admin thành công',
            token: sessionToken,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Lỗi khi đăng nhập Admin:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ADMIN LOGOUT - POST /api/auth/admin/logout
export const adminLogout = async (req, res) => {
    try {
        const sessionToken = req.sessionToken; // Được set bởi protectAdmin middleware
        
        if (sessionToken) {
            await revokeAdminSession(sessionToken, req.user.id);
        }

        res.status(200).json({
            message: 'Đăng xuất Admin thành công'
        });
    } catch (error) {
        console.error('Lỗi khi đăng xuất Admin:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ADMIN GET SESSIONS - GET /api/auth/admin/sessions
export const getAdminSessionsList = async (req, res) => {
    try {
        const sessions = await getAdminSessions(req.user.id);

        res.status(200).json({
            data: sessions
        });
    } catch (error) {
        console.error('Lỗi khi lấy admin sessions:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ADMIN REVOKE SESSION - DELETE /api/auth/admin/sessions/:id
export const revokeAdminSessionById = async (req, res) => {
    try {
        const { id } = req.params;

        await revokeAdminSession(id, req.user.id);

        res.status(200).json({
            message: 'Admin session đã được thu hồi'
        });
    } catch (error) {
        console.error('Lỗi khi revoke admin session:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ADMIN REVOKE ALL SESSIONS - DELETE /api/auth/admin/sessions
export const revokeAllAdminSessionsHandler = async (req, res) => {
    try {
        await revokeAllAdminSessions(req.user.id);

        res.status(200).json({
            message: 'Tất cả Admin sessions đã được thu hồi'
        });
    } catch (error) {
        console.error('Lỗi khi revoke all admin sessions:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ADMIN GET ME - GET /api/auth/admin/me
export const getAdminMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                name: true,
                phone: true,
                avatar: true,
                role: true,
                status: true,
                createdAt: true,
                updatedAt: true,
            }
        });

        if (!user) {
            return res.status(404).json({ 
                message: 'Không tìm thấy user' 
            });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error('Lỗi khi lấy thông tin admin:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};