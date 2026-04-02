export class ServiceError extends Error {
  constructor(code, message, meta = {}) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.meta = meta;
  }
}

export const createServiceError = (code, message, meta = {}) =>
  new ServiceError(code, message, meta);

export const serviceErrorToHttp = (error) => {
  if (!(error instanceof ServiceError)) {
    return {
      status: 500,
      body: {
        message: "Lỗi máy chủ nội bộ",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
    };
  }

  const statusMap = {
    VALIDATION_ERROR: 400,
    INVALID_CREDENTIALS: 401,
    INVALID_TOKEN: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
  };

  return {
    status: statusMap[error.code] || 500,
    body: {
      message: error.message,
      ...(process.env.NODE_ENV === "development" && { code: error.code, meta: error.meta }),
    },
  };
};
