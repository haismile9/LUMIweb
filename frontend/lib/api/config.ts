// Shared API URL configuration for frontend clients

const API_URL_ENV = process.env.NEXT_PUBLIC_API_URL;
const BACKEND_API_URL_ENV = process.env.NEXT_PUBLIC_BACKEND_API_URL;

// Prefer NEXT_PUBLIC_API_URL, fallback to NEXT_PUBLIC_BACKEND_API_URL for backward compatibility.
export const API_BASE_URL = API_URL_ENV || BACKEND_API_URL_ENV || 'http://127.0.0.1:5002/api';

export const IMAGE_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');
