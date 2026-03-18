export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface LoginFormValues {
  email: string;
  password: string;
}

export interface SetCredentialsPayload {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Type riêng cho API response
export interface LoginResponse extends SetCredentialsPayload {
  message?: string;
}

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: number | null;
}