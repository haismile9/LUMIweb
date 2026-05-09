import {
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
  forgotUserPassword,
  resetUserPassword,
  verifyUserEmail,
  resendUserVerificationEmail,
  refreshUserToken,
  getUserSessions,
  updateUserProfile,
  changeUserPassword,
  revokeUserSession,
  loginWithGoogle,
} from "../services/authService.js";
import { serviceErrorToHttp } from "../services/serviceError.js";

const getRequestMeta = (req) => ({
  userAgent: req.headers["user-agent"] || "Unknown",
  ipAddress: req.ip || req.connection?.remoteAddress || "Unknown",
});

/**
 * Set authentication tokens in httpOnly cookies
 */
const setTokenCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  // Access Token Cookie (short-lived)
  if (accessToken) {
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 3600 * 1000, // 1 hour
      path: '/',
    });
  }

  // Refresh Token Cookie (long-lived)
  if (refreshToken) {
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 3600 * 1000, // 7 days
      path: '/api/auth/refresh', // Specific path for security
    });
  }
};

/**
 * Clear authentication cookies
 */
const clearTokenCookies = (res) => {
  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
};

const sendServiceResponse = async (
  res,
  serviceCall,
  successStatus = 200,
  onSuccess = null
) => {
  try {
    const data = await serviceCall;

    // Handle cookie setting if tokens are present
    if (data.accessToken || data.refreshToken) {
      setTokenCookies(res, data.accessToken, data.refreshToken);
    }

    if (typeof onSuccess === "function") {
      await onSuccess(data, res);
    }

    return res.status(successStatus).json(data);
  } catch (error) {
    const { status, body } = serviceErrorToHttp(error);
    return res.status(status).json(body);
  }
};

export const register = async (req, res) =>
  sendServiceResponse(
    res,
    registerUser({
      name: req.body?.name,
      email: req.body?.email,
      password: req.body?.password,
      ...getRequestMeta(req),
    }),
    201
  );

export const login = async (req, res) =>
  sendServiceResponse(
    res,
    loginUser({
      email: req.body?.email,
      password: req.body?.password,
      sessionCartId: req.body?.sessionCartId || req.body?.cartId,
      userCartId: req.body?.userCartId,
      ...getRequestMeta(req),
    })
  );

export const getMe = async (req, res) => sendServiceResponse(res, getCurrentUser(req.user.id));

export const logout = async (req, res) => {
  // Clear cookies first
  clearTokenCookies(res);
  
  return sendServiceResponse(
    res,
    logoutUser(req.user.id, req.cookies?.refreshToken || req.body?.refreshToken)
  );
};

export const forgotPassword = async (req, res) =>
  sendServiceResponse(res, forgotUserPassword(req.body?.email));

export const resetPassword = async (req, res) =>
  sendServiceResponse(
    res,
    resetUserPassword({ token: req.body?.token, newPassword: req.body?.newPassword })
  );

export const verifyEmail = async (req, res) =>
  sendServiceResponse(res, verifyUserEmail(req.body?.token));

export const resendVerification = async (req, res) =>
  sendServiceResponse(
    res,
    resendUserVerificationEmail({
      userId: req.user?.id,
      email: req.body?.email,
    })
  );

export const refreshToken = async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  
  return sendServiceResponse(
    res, 
    refreshUserToken(token, getRequestMeta(req))
  );
};

export const getSessions = async (req, res) =>
  sendServiceResponse(res, getUserSessions(req.user.id));

export const updateProfile = async (req, res) =>
  sendServiceResponse(
    res,
    updateUserProfile({
      userId: req.user.id,
      currentEmail: req.user.email,
      currentName: req.user.name,
      currentPhone: req.user.phone,
      name: req.body?.name,
      email: req.body?.email,
      phone: req.body?.phone,
    })
  );

export const changePassword = async (req, res) => {
  const response = await sendServiceResponse(
    res,
    changeUserPassword({
      userId: req.user.id,
      currentPassword: req.body?.currentPassword,
      newPassword: req.body?.newPassword,
    })
  );
  
  // If password change was successful, all tokens are revoked on backend,
  // so we should clear cookies on frontend too.
  if (res.statusCode === 200) {
    clearTokenCookies(res);
  }
  
  return response;
};

export const revokeSession = async (req, res) =>
  sendServiceResponse(
    res,
    revokeUserSession({ sessionId: req.params.id, userId: req.user.id })
  );

export const loginwithGoogle = async (req, res) =>
  sendServiceResponse(
    res,
    loginWithGoogle({
      idToken: req.body?.idToken || req.body?.token,
      sessionCartId: req.body?.sessionCartId || req.body?.cartId,
      userCartId: req.body?.userCartId,
      ...getRequestMeta(req),
    })
  );