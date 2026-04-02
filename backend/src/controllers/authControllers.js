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
} from "../services/authService.js";
import {
  loginAdminUser,
  logoutAdminUser,
  listAdminSessions,
  revokeAdminSessionById as revokeAdminSessionByIdService,
  revokeAllAdminSessionsByUserId,
  getCurrentAdmin,
} from "../services/adminAuthService.js";
import { serviceErrorToHttp } from "../services/serviceError.js";

const getRequestMeta = (req) => ({
  userAgent: req.headers["user-agent"] || "Unknown",
  ipAddress: req.ip || req.connection?.remoteAddress || "Unknown",
});

const sendServiceResponse = async (
  res,
  serviceCall,
  successStatus = 200,
  onSuccess = null
) => {
  try {
    const data = await serviceCall;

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
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      ...getRequestMeta(req),
    }),
    201
  );

export const login = async (req, res) =>
  sendServiceResponse(
    res,
    loginUser({
      email: req.body.email,
      password: req.body.password,
      ...getRequestMeta(req),
    })
  );

export const getMe = async (req, res) => sendServiceResponse(res, getCurrentUser(req.user.id));

export const logout = async (req, res) =>
  sendServiceResponse(
    res,
    logoutUser(req.user.id, req.headers.authorization?.replace("Bearer ", ""))
  );

export const forgotPassword = async (req, res) =>
  sendServiceResponse(res, forgotUserPassword(req.body.email));

export const resetPassword = async (req, res) =>
  sendServiceResponse(
    res,
    resetUserPassword({ token: req.body.token, newPassword: req.body.newPassword })
  );

export const verifyEmail = async (req, res) =>
  sendServiceResponse(res, verifyUserEmail(req.body.token));

export const resendVerification = async (req, res) =>
  sendServiceResponse(
    res,
    resendUserVerificationEmail({
      userId: req.user?.id,
      email: req.body.email,
    })
  );

export const refreshToken = async (req, res) =>
  sendServiceResponse(res, refreshUserToken(req.body.refreshToken));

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
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
    })
  );

export const changePassword = async (req, res) =>
  sendServiceResponse(
    res,
    changeUserPassword({
      userId: req.user.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    })
  );

export const revokeSession = async (req, res) =>
  sendServiceResponse(
    res,
    revokeUserSession({ sessionId: req.params.id, userId: req.user.id })
  );

export const adminLogin = async (req, res) =>
  sendServiceResponse(
    res,
    loginAdminUser({
      email: req.body.email,
      password: req.body.password,
      ...getRequestMeta(req),
    })
  );

export const adminLogout = async (req, res) =>
  sendServiceResponse(
    res,
    logoutAdminUser({ refreshToken: req.body.refreshToken, email: req.user?.email })
  );

export const getAdminSessionsList = async (req, res) =>
  sendServiceResponse(res, listAdminSessions(req.user.id));

export const revokeAdminSessionById = async (req, res) =>
  sendServiceResponse(
    res,
    revokeAdminSessionByIdService({ sessionId: req.params.id, userId: req.user.id })
  );

export const revokeAllAdminSessionsHandler = async (req, res) =>
  sendServiceResponse(res, revokeAllAdminSessionsByUserId(req.user.id));

export const getAdminMe = async (req, res) =>
  sendServiceResponse(res, getCurrentAdmin(req.user.id));
