import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../config/db.js';

// Token configurations
const ACCESS_TOKEN_EXPIRY = '1h'; // 1 hour (as per request: 15m - 1h)
const REFRESH_TOKEN_EXPIRY_DAYS = 7; // 7 days

/**
 * Hash a plain token for database storage
 */
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate access token (short-lived JWT)
 */
export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
};

/**
 * Generate refresh token (long-lived random string)
 */
export const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString('hex');
};

/**
 * Generate both access and refresh tokens
 */
export const generateTokenPair = (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken();

  return {
    accessToken,
    refreshToken,
    expiresIn: 3600, // 1 hour in seconds
  };
};

/**
 * Verify access token
 */
export const verifyAccessToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.type !== 'access') {
      throw new Error('Invalid token type');
    }
    
    return decoded;
  } catch (error) {
    throw error;
  }
};

/**
 * Store refresh token in database (hashed)
 */
export const storeRefreshToken = async (userId, refreshToken, meta = {}) => {
  try {
    const hashedToken = hashToken(refreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

    // Store hashed token with device info
    await prisma.refreshToken.create({
      data: {
        userId: userId,
        token: hashedToken,
        userAgent: meta.userAgent || null,
        ipAddress: meta.ipAddress || null,
        expiresAt: expiresAt,
      },
    });

    return true;
  } catch (error) {
    console.error('Error storing refresh token:', error);
    return false;
  }
};

/**
 * Validate and rotate refresh token
 * Returns userId if valid, then deletes the used token (rotation)
 */
export const validateAndRotateRefreshToken = async (plainToken) => {
  try {
    const hashedToken = hashToken(plainToken);

    // Find token in database
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: hashedToken },
      include: { user: true }
    });

    if (!storedToken) {
      return null;
    }

    // Check if token is expired
    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      return null;
    }

    // Delete the used token (Rotation)
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });

    return storedToken.user;
  } catch (error) {
    console.error('Error validating refresh token:', error);
    return null;
  }
};

/**
 * Revoke a specific refresh token
 */
export const revokeRefreshToken = async (plainToken) => {
  try {
    const hashedToken = hashToken(plainToken);
    await prisma.refreshToken.delete({
      where: { token: hashedToken },
    });
    return true;
  } catch (error) {
    console.error('Error revoking refresh token:', error);
    return false;
  }
};

/**
 * Revoke all refresh tokens for a user
 */
export const revokeAllUserTokens = async (userId) => {
  try {
    await prisma.refreshToken.deleteMany({
      where: { userId: userId },
    });
    return true;
  } catch (error) {
    console.error('Error revoking all user tokens:', error);
    return false;
  }
};

/**
 * Cleanup expired tokens
 */
export const cleanupExpiredTokens = async () => {
  try {
    const result = await prisma.refreshToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
    
    return result.count;
  } catch (error) {
    console.error('Error cleaning up tokens:', error);
    return 0;
  }
};
