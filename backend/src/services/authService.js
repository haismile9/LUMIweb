import prisma from "../config/db.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { sendPasswordResetEmail, sendVerificationEmail } from "./emailService.js";
import {
  generateTokenPair,
  storeRefreshToken,
} from "./jwtService.js";
import { createServiceError } from "./serviceError.js";
import getRedisClient from "../config/redis.js";


const generateResetToken = () => crypto.randomBytes(32).toString("hex");
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const verifyGoogleIdToken = async (idToken) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw createServiceError("SERVER_ERROR", "Thiếu cấu hình GOOGLE_CLIENT_ID");
  }

  if (!idToken) {
    throw createServiceError("VALIDATION_ERROR", "Google ID token là bắt buộc");
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email || !payload?.name) {
      return null;
    }

    if (payload.email_verified === false) {
      throw createServiceError("FORBIDDEN", "Email Google chưa được xác minh");
    }

    return {
      email: payload.email,
      name: payload.name,
      picture: payload.picture || null,
      sub: payload.sub,
    };
  } catch (error) {
    if (error?.code && error?.message) {
      throw error;
    }
    return null;
  }
};

export const registerUser = async ({ name, email, password, userAgent, ipAddress }) => {
  if (!email || !password) {
    throw createServiceError("VALIDATION_ERROR", "Vui lòng cung cấp email và password");
  }

  if (password.length < 6) {
    throw createServiceError("VALIDATION_ERROR", "Password phải có ít nhất 6 ký tự");
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw createServiceError("CONFLICT", "Email đã được sử dụng");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      name: name || null,
      password: hashedPassword,
      role: "CUSTOMER",
      status: "INACTIVE",
      emailVerified: null,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  const verificationEmailResult = await sendUserVerificationEmail(user.id);

  return {
    message: "Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.",
    user,
    verificationRequired: true,
    ...(process.env.NODE_ENV === "development" && verificationEmailResult.verificationToken
      ? { verificationToken: verificationEmailResult.verificationToken }
      : {}),
  };
};

const mergeSessionCartOnLogin = async ({ userId, sessionCartId, userCartId }) => {
  if (!sessionCartId) {
    return null;
  }

  const sessionCart = await prisma.cart.findUnique({
    where: { id: sessionCartId },
    include: { items: true },
  });

  if (!sessionCart) {
    return null;
  }

  // Do not merge carts that belong to another user.
  if (sessionCart.userId && sessionCart.userId !== userId) {
    return null;
  }

  let userCart = userCartId
    ? await prisma.cart.findUnique({ where: { id: userCartId } })
    : await prisma.cart.findFirst({ where: { userId } });

  if (userCart && userCart.userId && userCart.userId !== userId) {
    userCart = null;
  }

  if (!userCart) {
    userCart = await prisma.cart.create({
      data: { userId },
    });
  }

  if (sessionCart.id === userCart.id) {
    return userCart.id;
  }

  for (const item of sessionCart.items) {
    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: userCart.id,
        variantId: item.variantId,
      },
    });

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + item.quantity },
      });
    } else {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { cartId: userCart.id },
      });
    }
  }

  await prisma.cart.delete({ where: { id: sessionCart.id } });
  return userCart.id;
};

export const loginUser = async ({
  email,
  password,
  userAgent,
  ipAddress,
  sessionCartId,
  userCartId,
 }) => {
  if (!email || !password) {
    throw createServiceError("VALIDATION_ERROR", "Vui lòng điền email và password");
  }

  // Sanitize userAgent and ipAddress nếu cần để tránh injection
  const sanitizedUserAgent = (userAgent || "Unknown").substring(0, 255);
  const sanitizedIpAddress = (ipAddress || "Unknown").substring(0, 45);

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      role: true,
      status: true,
      emailVerified: true,
    },
  });

  if (!user) {
    throw createServiceError("INVALID_CREDENTIALS", "Email hoặc password không đúng");
  }

  if (user.status === "INACTIVE") {
    throw createServiceError("FORBIDDEN", "Tài khoản đã bị vô hiệu hóa");
  }

  if (user.status === "SUSPENDED") {
    throw createServiceError("FORBIDDEN", "Tài khoản đã bị tạm khóa");
  }

  if (!user.emailVerified) {
    throw createServiceError("FORBIDDEN", "Vui lòng xác thực email trước khi đăng nhập");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw createServiceError("INVALID_CREDENTIALS", "Email hoặc password không đúng");
  }

  const { accessToken, refreshToken, expiresIn } = await generateTokenPair(user);

  await storeRefreshToken(user.id, refreshToken, {
    userAgent: sanitizedUserAgent,
    ipAddress: sanitizedIpAddress,
  });

  let mergedCartId = null;
  if (sessionCartId) {
    try {
      mergedCartId = await mergeSessionCartOnLogin({
        userId: user.id,
        sessionCartId,
        userCartId,
      });
    } catch (mergeError) {
      // Cart merge should not block login.
      console.warn("[loginUser] Failed to merge guest cart:", mergeError.message);
    }
  }

  // Log security event for audit trail
  console.info("[loginUser] User logged in successfully", {
    userId: user.id,
    email: user.email,
    ipAddress: sanitizedIpAddress,
    hasCart: !!sessionCartId,
    timestamp: new Date().toISOString(),
  });

  const { password: _password, ...userWithoutPassword } = user;

  return {
    message: "Đăng nhập thành công",
    accessToken,
    refreshToken,
    expiresIn,
    user: userWithoutPassword,
    mergedCartId,
  };
};

export const getCurrentUser = async (userId) => {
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
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw createServiceError("NOT_FOUND", "Không tìm thấy user");
  }

  return user;
};

export const logoutUser = async (userId, token) => {
  if (token) {
    const { revokeRefreshToken } = await import("./jwtService.js");
    await revokeRefreshToken(token);
  }

  return { message: "Đăng xuất thành công" };
};



export const sendUserVerificationEmail = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw createServiceError("NOT_FOUND", "Không tìm thấy user");
  }

  if (user.emailVerified) {
    throw createServiceError("VALIDATION_ERROR", "Email đã được xác thực");
  }

  const verificationToken = generateResetToken();
  const redis = await getRedisClient();

  try {
    await redis.setEx(`emailVerification:${verificationToken}`, 3600, String(userId));
  } catch (redisError) {
    console.error("❌ Redis error:", redisError.message);
    throw createServiceError("SERVER_ERROR", "Lỗi Redis: " + redisError.message);
  }

  try {
    await sendVerificationEmail(user.email, verificationToken);
  } catch (emailError) {
    console.error("Lỗi khi gửi email:", emailError);
  }

  return {
    message: "Email xác thực đã được gửi",
    ...(process.env.NODE_ENV === "development" && { verificationToken }),
  };
};

export const resendUserVerificationEmail = async ({ userId, email }) => {
  if (userId) {
    return sendUserVerificationEmail(userId);
  }

  if (!email) {
    throw createServiceError("VALIDATION_ERROR", "Vui lòng cung cấp email hoặc đăng nhập để gửi lại email xác thực");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw createServiceError("NOT_FOUND", "Không tìm thấy user");
  }

  return sendUserVerificationEmail(user.id);
};

export const verifyUserEmail = async (token) => {
  if (!token) {
    throw createServiceError("VALIDATION_ERROR", "Token là bắt buộc");
  }

  const redis = await getRedisClient();
  const userId = await redis.get(`emailVerification:${token}`);

  if (!userId) {
    throw createServiceError("INVALID_TOKEN", "Link xác thực không hợp lệ hoặc đã hết hạn");
  }

  // Tìm User để đảm bảo User vẫn tồn tại
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw createServiceError("NOT_FOUND", "Người dùng không còn tồn tại trên hệ thống");
  }

  // Cập nhật user: set emailVerified và status = ACTIVE
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: new Date(),
      status: "ACTIVE",
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
    },
  });

  // Xóa token khỏi Redis
  await redis.del(`emailVerification:${token}`);

  // Auto-login: Generate tokens sau khi verify thành công
  const { accessToken, refreshToken, expiresIn } = await generateTokenPair(updatedUser);

  await storeRefreshToken(updatedUser.id, refreshToken, {
    userAgent: "Unknown",
    ipAddress: "Unknown",
  });

  return {
    message: "Email đã được xác thực thành công. Tự động đăng nhập...",
    accessToken,
    refreshToken,
    expiresIn,
    user: updatedUser,
  };
};




export const updateUserProfile = async ({
  userId,
  currentEmail,
  currentName,
  currentPhone,
  name,
  email,
  phone,
 }) => {
  const isEmailChanged = email && email !== currentEmail;

  if (email && email !== currentEmail) {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw createServiceError("CONFLICT", "Email đã được sử dụng");
    }
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      name: name || currentName,
      email: email || currentEmail,
      phone: phone !== undefined ? phone : currentPhone,
      ...(isEmailChanged && {
        emailVerified: null,
        status: "INACTIVE",
      }),
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      status: true,
      emailVerified: true,
    },
  });

  if (isEmailChanged) {
    try {
      await sendUserVerificationEmail(userId);
    } catch (emailError) {
      console.error("Lỗi khi gửi email xác thực sau cập nhật email:", emailError);
    }
  }

  return {
    message: "Cập nhật thông tin thành công",
    user: updatedUser,
    ...(isEmailChanged && { verificationRequired: true }),
  };
};

export const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) {
    throw createServiceError(
      "VALIDATION_ERROR",
      "Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới"
    );
  }

  if (newPassword.length < 6) {
    throw createServiceError("VALIDATION_ERROR", "Mật khẩu mới phải có ít nhất 6 ký tự");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const isMatch = await bcrypt.compare(currentPassword, user.password);

  if (!isMatch) {
    throw createServiceError("INVALID_CREDENTIALS", "Mật khẩu hiện tại không đúng");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  // Revoke all tokens on password change (Security best practice)
  const { revokeAllUserTokens } = await import("./jwtService.js");
  await revokeAllUserTokens(userId);

  return { message: "Đổi mật khẩu thành công. Bạn đã được đăng xuất khỏi các thiết bị khác." };
};

export const forgotUserPassword = async (email) => {
  if (!email) {
    throw createServiceError("VALIDATION_ERROR", "Vui lòng cung cấp email");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { message: "Nếu email tồn tại, chúng tôi đã gửi link reset password" };
  }

  const resetToken = generateResetToken();
  const resetTokenExpiry = new Date(Date.now() + 3600);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken,
      resetTokenExpiry,
    },
  });

  try {
    await sendPasswordResetEmail(email, resetToken);
  } catch (emailError) {
    console.error("Lỗi khi gửi email:", emailError);
  }

  return {
    message: "Nếu email tồn tại, chúng tôi đã gửi link reset password",
    ...(process.env.NODE_ENV === "development" && { resetToken }),
  };
};

export const resetUserPassword = async ({ token, newPassword }) => {
  if (!token || !newPassword) {
    throw createServiceError("VALIDATION_ERROR", "Token và password mới là bắt buộc");
  }

  if (newPassword.length < 6) {
    throw createServiceError("VALIDATION_ERROR", "Password phải có ít nhất 6 ký tự");
  }


  const user = await prisma.user.findFirst({
    where: {
      resetTokenExpiry: { gte: new Date() },
    },
  });

  if (!user) {
    throw createServiceError("INVALID_TOKEN", "Token không hợp lệ hoặc đã hết hạn");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,

    },
  });

  return { message: "Password đã được cập nhật thành công" };
};



// Token và session management có thể được mở rộng thêm các chức năng như:
// - Revoke all sessions (logout tất cả thiết bị)
// - Get active sessions (danh sách các thiết bị đang đăng nhập)
// - Refresh token (làm mới access token bằng refresh token)
// - Middleware kiểm tra quyền truy cập dựa trên role và status của user
export const refreshUserToken = async (token, meta = {}) => {
  if (!token) {
    throw createServiceError("VALIDATION_ERROR", "Refresh token là bắt buộc");
  }

  const { validateAndRotateRefreshToken, generateTokenPair, storeRefreshToken } = await import("./jwtService.js");
  
  // Validate and rotate (delete old)
  const user = await validateAndRotateRefreshToken(token);
  
  if (!user) {
    throw createServiceError("INVALID_TOKEN", "Refresh token không hợp lệ, đã hết hạn hoặc đã được sử dụng");
  }

  if (user.status !== "ACTIVE") {
    throw createServiceError("FORBIDDEN", "User đã bị vô hiệu hóa");
  }

  // Generate new pair
  const { accessToken, refreshToken, expiresIn } = await generateTokenPair(user);

  // Store new refresh token
  await storeRefreshToken(user.id, refreshToken, meta);

  return {
    accessToken,
    refreshToken,
    expiresIn,
    message: "Làm mới token thành công",
  };
};

export const getUserSessions = async (userId) => {
  const sessions = await prisma.refreshToken.findMany({
    where: {
      userId,
      expiresAt: { gte: new Date() },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  return { data: sessions };
};

export const revokeUserSession = async ({ sessionId, userId }) => {
  const session = await prisma.refreshToken.findFirst({
    where: {
      id: sessionId,
      userId,
    },
  });

  if (!session) {
    throw createServiceError("NOT_FOUND", "Không tìm thấy session");
  }

  await prisma.refreshToken.delete({ where: { id: sessionId } });

  return { message: "Session đã được thu hồi" };
};



export const loginWithGoogle = async ({ idToken, userAgent, ipAddress, sessionCartId, userCartId }) => {
  // Xác thực idToken với Google và lấy thông tin user
  const googleUser = await verifyGoogleIdToken(idToken);
  if (!googleUser) {
    throw createServiceError("INVALID_TOKEN", "Google ID token không hợp lệ");
  }

  // Prisma schema currently requires password, so generate a random hash for new Google users.
  const generatedPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);

  // Tìm hoặc tạo user trong database (atomic operation using upsert)
  // Fix: Use upsert to prevent race condition with concurrent requests
  const user = await prisma.user.upsert({
    where: { email: googleUser.email },
    update: {
      // Cập nhật name và avatar nếu user đã tồn tại
      name: googleUser.name,
      avatar: googleUser.picture,
    },
    create: {
      email: googleUser.email,
      name: googleUser.name,
      avatar: googleUser.picture,
      password: generatedPasswordHash,
      role: "CUSTOMER",
      status: "ACTIVE",
      emailVerified: new Date(),
    },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      role: true,
      status: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // Fix: Check user status after upsert - prevent disabled accounts from logging in
  if (user.status === "INACTIVE") {
    throw createServiceError("FORBIDDEN", "Tài khoản đã bị vô hiệu hóa");
  }

  if (user.status === "SUSPENDED") {
    throw createServiceError("FORBIDDEN", "Tài khoản đã bị tạm khóa");
  }

  // Sanitize userAgent and ipAddress
  const sanitizedUserAgent = (userAgent || "Unknown").substring(0, 255);
  const sanitizedIpAddress = (ipAddress || "Unknown").substring(0, 45);

  // Tạo token pair và lưu refresh token
  const { accessToken, refreshToken, expiresIn } = await generateTokenPair(user);

  await storeRefreshToken(user.id, refreshToken, {
    userAgent: sanitizedUserAgent,
    ipAddress: sanitizedIpAddress,
  });

  // Merge cart nếu có 
  let mergedCartId = null;
  if (sessionCartId) {
    try {
      mergedCartId = await mergeSessionCartOnLogin({
        userId: user.id,
        sessionCartId,
        userCartId,
      });
    } catch (mergeError) {
      // Cart merge không critical - không block login
      console.warn("[loginWithGoogle] Failed to merge guest cart:", mergeError.message);
    } 
  }

  // Log security event for audit trail
  console.info("[loginWithGoogle] User logged in successfully", {
    userId: user.id,
    email: user.email,
    ipAddress: sanitizedIpAddress,
    hasCart: !!sessionCartId,
    timestamp: new Date().toISOString(),
  });

  return {
    message: "Đăng nhập bằng Google thành công",
    accessToken,
    refreshToken,
    expiresIn,
    user,
    mergedCartId,
  };
}