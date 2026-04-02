import prisma from "../config/db.js";
import bcrypt from "bcryptjs";
import { generateTokenPair, revokeRefreshToken, storeRefreshToken } from "./jwtService.js";
import {
  getAdminSessions,
  revokeAdminSession,
  revokeAllAdminSessions,
} from "./adminSessionService.js";
import { createServiceError } from "./serviceError.js";

export const loginAdminUser = async ({ email, password, userAgent, ipAddress }) => {
  if (!email || !password) {
    throw createServiceError("VALIDATION_ERROR", "Vui lòng điền email và password");
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    throw createServiceError("INVALID_CREDENTIALS", "Email hoặc password không đúng");
  }

  if (user.role !== "ADMIN") {
    throw createServiceError("FORBIDDEN", "Chỉ Admin mới có thể đăng nhập");
  }

  if (user.status !== "ACTIVE") {
    throw createServiceError("FORBIDDEN", "Tài khoản đã bị vô hiệu hóa hoặc tạm khóa");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw createServiceError("INVALID_CREDENTIALS", "Email hoặc password không đúng");
  }

  const { accessToken, refreshToken, expiresIn } = await generateTokenPair(user, {
    userAgent: userAgent || "Unknown",
    ipAddress: ipAddress || "Unknown",
  });

  await storeRefreshToken(user.id, refreshToken);

  const { password: _password, ...userWithoutPassword } = user;

  return {
    message: "Đăng nhập Admin thành công",
    accessToken,
    refreshToken,
    expiresIn,
    user: userWithoutPassword,
  };
};

export const logoutAdminUser = async ({ refreshToken, email }) => {
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
    if (email) {
      console.log(`Revoked refresh token for user ${email}`);
    }
  }

  return { message: "Đăng xuất Admin thành công" };
};

export const listAdminSessions = async (userId) => {
  const sessions = await getAdminSessions(userId);
  return { data: sessions };
};

export const revokeAdminSessionById = async ({ sessionId, userId }) => {
  await revokeAdminSession(sessionId, userId);
  return { message: "Admin session đã được thu hồi" };
};

export const revokeAllAdminSessionsByUserId = async (userId) => {
  await revokeAllAdminSessions(userId);
  return { message: "Tất cả Admin sessions đã được thu hồi" };
};

export const getCurrentAdmin = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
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
    },
  });

  if (!user) {
    throw createServiceError("NOT_FOUND", "Không tìm thấy user");
  }

  return user;
};
