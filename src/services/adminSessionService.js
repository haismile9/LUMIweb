import getRedisClient from "../config/redis.js";
import crypto from "crypto";

const ADMIN_SESSION_PREFIX = "admin_session:";
const ADMIN_SESSION_TTL = 8 * 60 * 60; // 8 hours in seconds

/**
 * Admin Session Service - Sử dụng Redis để quản lý session admin
 * Ưu điểm:
 * - Revoke ngay lập tức (xóa key trong Redis)
 * - Tự động hết hạn (TTL)
 * - Nhanh hơn PostgreSQL 10-100x
 * - Không cần cleanup job
 */

/**
 * Tạo admin session mới
 * @param {Object} user - User object
 * @param {Object} metadata - IP, User Agent, etc.
 * @returns {string} Session token
 */
export const createAdminSession = async (user, metadata = {}) => {
    const redisClient = await getRedisClient();
    const sessionId = crypto.randomBytes(32).toString("hex");
    const sessionKey = `${ADMIN_SESSION_PREFIX}${sessionId}`;
    
    const sessionData = {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        userAgent: metadata.userAgent || "Unknown",
        ipAddress: metadata.ipAddress || "Unknown",
        createdAt: new Date().toISOString(),
    };
    
    await redisClient.setEx(
        sessionKey,
        ADMIN_SESSION_TTL,
        JSON.stringify(sessionData)
    );
    
    // Lưu danh sách sessions của user để có thể list/revoke all
    const userSessionsKey = `admin_user_sessions:${user.id}`;
    await redisClient.sAdd(userSessionsKey, sessionId);
    await redisClient.expire(userSessionsKey, ADMIN_SESSION_TTL);
    
    console.log(`✅ Created admin session for ${user.email}`);
    
    return sessionId;
};

/**
 * Validate admin session
 * @param {string} sessionId - Session token
 * @returns {Object|null} User data hoặc null nếu không hợp lệ
 */
export const validateAdminSession = async (sessionId) => {
    if (!sessionId) return null;
    
    const redisClient = await getRedisClient();
    const sessionKey = `${ADMIN_SESSION_PREFIX}${sessionId}`;
    const sessionData = await redisClient.get(sessionKey);
    
    if (!sessionData) {
        return null;
    }
    
    try {
        const session = JSON.parse(sessionData);
        
        // Refresh TTL on each validation (sliding expiration)
        await redisClient.expire(sessionKey, ADMIN_SESSION_TTL);
        
        return session;
    } catch (error) {
        console.error("Error parsing admin session:", error);
        return null;
    }
};

/**
 * Revoke admin session
 * @param {string} sessionId - Session token
 * @param {string} userId - User ID để xóa khỏi danh sách
 */
export const revokeAdminSession = async (sessionId, userId) => {
    const redisClient = await getRedisClient();
    const sessionKey = `${ADMIN_SESSION_PREFIX}${sessionId}`;
    await redisClient.del(sessionKey);
    
    if (userId) {
        const userSessionsKey = `admin_user_sessions:${userId}`;
        await redisClient.sRem(userSessionsKey, sessionId);
    }
    
    console.log(`🔒 Revoked admin session: ${sessionId.substring(0, 8)}...`);
};

/**
 * Revoke tất cả sessions của một admin user
 * @param {string} userId - User ID
 */
export const revokeAllAdminSessions = async (userId) => {
    const redisClient = await getRedisClient();
    const userSessionsKey = `admin_user_sessions:${userId}`;
    const sessionIds = await redisClient.sMembers(userSessionsKey);
    
    for (const sessionId of sessionIds) {
        const sessionKey = `${ADMIN_SESSION_PREFIX}${sessionId}`;
        await redisClient.del(sessionKey);
    }
    
    await redisClient.del(userSessionsKey);
    
    console.log(`🔒 Revoked all admin sessions for user: ${userId}`);
};

/**
 * Lấy danh sách sessions của admin user
 * @param {string} userId - User ID
 * @returns {Array} Danh sách sessions
 */
export const getAdminSessions = async (userId) => {
    const redisClient = await getRedisClient();
    const userSessionsKey = `admin_user_sessions:${userId}`;
    const sessionIds = await redisClient.sMembers(userSessionsKey);
    
    const sessions = [];
    
    for (const sessionId of sessionIds) {
        const sessionKey = `${ADMIN_SESSION_PREFIX}${sessionId}`;
        const sessionData = await redisClient.get(sessionKey);
        
        if (sessionData) {
            const session = JSON.parse(sessionData);
            const ttl = await redisClient.ttl(sessionKey);
            
            sessions.push({
                id: sessionId,
                userAgent: session.userAgent,
                ipAddress: session.ipAddress,
                createdAt: session.createdAt,
                expiresIn: ttl, // seconds remaining
            });
        } else {
            // Session hết hạn, xóa khỏi set
            await redisClient.sRem(userSessionsKey, sessionId);
        }
    }
    
    return sessions;
};

export default {
    createAdminSession,
    validateAdminSession,
    revokeAdminSession,
    revokeAllAdminSessions,
    getAdminSessions,
};
