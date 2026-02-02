import jwt from "jsonwebtoken";
import prisma from "../config/db.js";
import { validateAdminSession } from "../services/adminSessionService.js";

// ============================================================================
// CUSTOMER AUTH - JWT đơn giản (không cần DB lookup mỗi request)
// Ưu điểm: Nhanh, scale tốt, phù hợp cho frontend e-commerce
// ============================================================================

// Optional auth: Authenticate if token exists, but don't require it
export const optionalAuth = async (req, res, next) => {
    try {
        let token;

        // Get token from Authorization header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // If no token, continue as guest (req.user = null)
        if (!token) {
            req.user = null;
            return next();
        }

        // Verify token (JWT only - không cần DB lookup)
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Lấy user info từ database (cần thiết để check status)
            const user = await prisma.user.findUnique({
                where: { id: decoded.id },
                select: {
                    id: true,
                    email: true,
                    name: true,
                    role: true,
                    status: true,
                }
            });

            if (!user || user.status !== 'ACTIVE') {
                req.user = null;
                return next();
            }

            req.user = user;
            next();
        } catch (error) {
            // Invalid token - continue as guest
            req.user = null;
            next();
        }
    } catch (error) {
        console.error('Error in optionalAuth:', error);
        req.user = null;
        next();
    }
};

// Customer protect - JWT đơn giản
export const protect = async (req, res, next) => {
    try {
        let token;

        // Lấy token từ header Authorization
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // Kiểm tra nếu không có token
        if (!token) {
            return res.status(401).json({ 
                message: 'Không có token, truy cập bị từ chối' 
            });
        }

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Lấy user từ database
        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                status: true,
            }
        });

        if (!user) {
            return res.status(401).json({ 
                message: 'User không tồn tại' 
            });
        }

        // Kiểm tra status
        if (user.status !== 'ACTIVE') {
            return res.status(403).json({ 
                message: 'Tài khoản đã bị khóa hoặc vô hiệu hóa' 
            });
        }

        req.user = user;
        next();

    } catch (error) {
        console.error('Lỗi xác thực người dùng:', error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                message: 'Token không hợp lệ' 
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                message: 'Token đã hết hạn' 
            });
        }

        res.status(401).json({ 
            message: 'Xác thực thất bại' 
        });
    }
};

// ============================================================================
// ADMIN AUTH - Redis Session (bảo mật cao, revoke ngay lập tức)
// Ưu điểm: Revoke session ngay, track sessions, tự động hết hạn
// ============================================================================

// Admin protect - Redis session validation
export const protectAdmin = async (req, res, next) => {
    try {
        let sessionToken;

        // Lấy session token từ header Authorization
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            sessionToken = req.headers.authorization.split(' ')[1];
        }

        // Kiểm tra nếu không có token
        if (!sessionToken) {
            return res.status(401).json({ 
                message: 'Không có session token, truy cập bị từ chối' 
            });
        }

        // Validate session từ Redis
        const sessionData = await validateAdminSession(sessionToken);

        if (!sessionData) {
            return res.status(401).json({ 
                message: 'Session không hợp lệ hoặc đã hết hạn' 
            });
        }

        // Kiểm tra role
        if (sessionData.role !== 'ADMIN') {
            return res.status(403).json({ 
                message: 'Chỉ Admin mới có quyền truy cập' 
            });
        }

        // Verify user vẫn active trong database
        const user = await prisma.user.findUnique({
            where: { id: sessionData.userId },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                status: true,
            }
        });

        if (!user || user.status !== 'ACTIVE' || user.role !== 'ADMIN') {
            return res.status(403).json({ 
                message: 'Tài khoản Admin không hợp lệ hoặc đã bị khóa' 
            });
        }

        req.user = user;
        req.sessionToken = sessionToken; // Để có thể logout
        next();

    } catch (error) {
        console.error('Lỗi xác thực Admin:', error);
        res.status(401).json({ 
            message: 'Xác thực Admin thất bại' 
        });
    }
};

// ============================================================================
// ROLE-BASED AUTHORIZATION
// ============================================================================

// Middleware kiểm tra role
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ 
                message: 'Không có quyền truy cập' 
            });
        }
        next();
    };
};

// Middleware chỉ cho phép Admin (dùng cho routes sử dụng protect thay vì protectAdmin)
export const adminOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ 
            message: 'Vui lòng đăng nhập' 
        });
    }
    
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ 
            message: 'Chỉ Admin mới có quyền truy cập' 
        });
    }
    
    next();
};