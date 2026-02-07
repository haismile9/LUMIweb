import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../config/db.js';

// Token configurations
const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d'; // 7 days

/**
 * Generate access token (short-lived)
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
 * Generate refresh token (long-lived)
 */
export const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      type: 'refresh',
      jti: crypto.randomBytes(16).toString('hex'), // JWT ID for revocation
    },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
};

/**
 * Generate both access and refresh tokens
 */
export const generateTokenPair = (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    accessToken,
    refreshToken,
    expiresIn: 900, // 15 minutes in seconds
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
 * Verify refresh token
 */
export const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );
    
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    
    return decoded;
  } catch (error) {
    throw error;
  }
};

/**
 * Store refresh token in database (for revocation)
 */
export const storeRefreshToken = async (userId, refreshToken) => {
  try {
    const decoded = verifyRefreshToken(refreshToken);
    const expiresAt = new Date(decoded.exp * 1000);

    // Delete old refresh tokens for this user
    await prisma.refreshToken.deleteMany({
      where: {
        userId: userId,
        expiresAt: {
          lt: new Date(), // Delete expired tokens
        },
      },
    });

    // Store new refresh token
    await prisma.refreshToken.create({
      data: {
        userId: userId,
        token: refreshToken,
        jti: decoded.jti,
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
 * Validate refresh token from database
 */
export const validateRefreshToken = async (token) => {
  try {
    const decoded = verifyRefreshToken(token);

    // Check if token exists in database and not revoked
    const storedToken = await prisma.refreshToken.findUnique({
      where: {
        token: token,
      },
    });

    if (!storedToken) {
      return null;
    }

    // Check if token is expired
    if (storedToken.expiresAt < new Date()) {
      // Delete expired token
      await prisma.refreshToken.delete({
        where: { id: storedToken.id },
      });
      return null;
    }

    return decoded;
  } catch (error) {
    console.error('Error validating refresh token:', error);
    return null;
  }
};

/**
 * Revoke refresh token
 */
export const revokeRefreshToken = async (token) => {
  try {
    await prisma.refreshToken.delete({
      where: { token: token },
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
 * Cleanup expired tokens (can be run periodically)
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
    
    console.log(`🧹 Cleaned up ${result.count} expired refresh tokens`);
    return result.count;
  } catch (error) {
    console.error('Error cleaning up tokens:', error);
    return 0;
  }
};
