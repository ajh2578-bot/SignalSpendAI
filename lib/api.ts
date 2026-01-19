import { resolveApiUrl } from './config';
import { getToken } from './utils/user';

type ApiRequestOptions = {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
};

async function buildHeaders(options: ApiRequestOptions) {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  if (options.auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export async function apiRequest(path: string, options: ApiRequestOptions = {}) {
  const url = resolveApiUrl(path);
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 15000;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let abortHandler: (() => void) | null = null;

  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    abortHandler = () => controller.abort();
    options.signal.addEventListener('abort', abortHandler);
  }

  if (timeoutMs > 0) {
    timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  }

  try {
    const headers = await buildHeaders(options);
    const method = options.method || (options.body !== undefined ? 'POST' : 'GET');
    const body = options.body !== undefined ? JSON.stringify(options.body) : undefined;

    return await fetch(url, {
      method,
      headers,
      body,
      signal: controller.signal,
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (options.signal && abortHandler) {
      options.signal.removeEventListener('abort', abortHandler);
    }
  }
}

export async function apiJson<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const resp = await apiRequest(path, options);
  const text = await resp.text();
  const data = text ? JSON.parse(text) : null;

  if (!resp.ok) {
    const message =
      (data && (data.error || data.message || data.detail)) ||
      `Request failed (${resp.status})`;
    const err = new Error(message);
    (err as any).status = resp.status;
    (err as any).data = data;
    throw err;
  }

  return data as T;
}
