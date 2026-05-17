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
}

// Type riêng cho API response
export interface LoginResponse extends SetCredentialsPayload {
  message?: string;
  accessToken?: string; // Optional if still sent in body but not used
  refreshToken?: string;
  expiresIn?: number;
}

export interface AuthState {
  user: AuthUser | null;
}