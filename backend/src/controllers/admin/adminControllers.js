import {
  loginAdminUser,
  logoutAdminUser,
  listAdminSessions,
  revokeAdminSessionById as revokeAdminSessionByIdService,
  revokeAllAdminSessionsByUserId,
  getCurrentAdmin,
} from "../../services/adminAuthService.js";
import { serviceErrorToHttp } from "../../services/serviceError.js";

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