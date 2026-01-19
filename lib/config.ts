const DEFAULT_API_BASE_URL = 'http://localhost:8000';

function normalizeBaseUrl(value: string) {
  return value.replace(/\/+$/, '');
}

export const API_BASE_URL = normalizeBaseUrl(
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_BASE_URL
);

export const APP_ENV =
  process.env.EXPO_PUBLIC_APP_ENV ||
  (process.env.NODE_ENV === 'production' ? 'production' : 'development');

export const IS_DEV = typeof __DEV__ !== 'undefined' ? __DEV__ : APP_ENV !== 'production';

export const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN || '';
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@signalspend.app';
export const SUPPORT_URL = process.env.EXPO_PUBLIC_SUPPORT_URL || '';

export function resolveApiUrl(path: string) {
  if (!path) return API_BASE_URL;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}
