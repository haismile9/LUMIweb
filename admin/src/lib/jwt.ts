// Utility functions for JWT token handling

/**
 * Decode JWT token without verification (client-side only)
 */
export function decodeJWT(token: string): any {
  try {
    if (!token || typeof token !== 'string') {
      return null;
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      console.warn('Invalid JWT token format');
      return null;
    }

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding JWT:', error);
    return null;
  }
}

/**
 * Check if token is JWT format (has 3 parts separated by dots)
 */
export function isJWTFormat(token: string): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  
  const parts = token.split('.');
  return parts.length === 3;
}

/**
 * Get token expiry time in milliseconds
 * Returns null for non-JWT tokens
 */
export function getTokenExpiryTime(token: string): number | null {
  if (!isJWTFormat(token)) {
    return null;
  }
  
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) {
    return null;
  }
  
  return decoded.exp * 1000; // Convert to milliseconds
}

/**
 * Get remaining time until token expires (in milliseconds)
 * Returns MAX_SAFE_INTEGER for non-JWT tokens (session tokens)
 */
export function getTokenRemainingTime(token: string): number {
  if (!isJWTFormat(token)) {
    // Session tokens - return very large number (effectively no expiry on client)
    return Number.MAX_SAFE_INTEGER;
  }
  
  const expiryTime = getTokenExpiryTime(token);
  if (!expiryTime) {
    return 0;
  }
  
  const remainingTime = expiryTime - Date.now();
  return Math.max(0, remainingTime);
}

/**
 * Check if JWT token is expired
 * Returns false for non-JWT tokens (session tokens)
 */
export function isTokenExpired(token: string): boolean {
  if (!isJWTFormat(token)) {
    return false;
  }
  
  const remainingTime = getTokenRemainingTime(token);
  return remainingTime <= 0;
}