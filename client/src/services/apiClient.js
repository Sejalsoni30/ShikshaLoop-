import { auth } from '../config/firebase.js';

export function resolveApiBaseUrl(rawValue = import.meta.env.VITE_API_BASE_URL) {
  const raw = typeof rawValue === 'string' ? rawValue.trim() : '';
  if (!raw || raw === 'VITE_API_BASE_URL') {
    return '/api/v1';
  }
  const withProto =
    !raw.startsWith('/') && !/^https?:\/\//i.test(raw) ? `https://${raw}` : raw;
  const cleaned = withProto.replace(/\/+$/, '');
  if (/^https?:\/\/[^/]+$/i.test(cleaned)) {
    return `${cleaned}/api/v1`;
  }
  return cleaned;
}

const BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  constructor(message, status, code = 'API_ERROR', details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, requireAuth = true, signal } = options;

  const requestHeaders = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...headers
  };

  if (requireAuth && auth?.currentUser) {
    const idToken = await auth.currentUser.getIdToken();
    requestHeaders.Authorization = `Bearer ${idToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal
  });

  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    if ((response.status === 404 || response.status === 405) && !json) {
      throw new ApiError(
        `Backend API route not found (HTTP ${response.status}). Check that server/ is deployed and VITE_API_BASE_URL points to https://<your-backend>.vercel.app/api/v1.`,
        response.status,
        'API_ENDPOINT_UNREACHABLE'
      );
    }

    const errMsg = json?.error?.message || `Request failed (${response.status})`;
    const errCode = json?.error?.code || 'REQUEST_FAILED';
    const errDetails = json?.error?.details || [];
    throw new ApiError(errMsg, response.status, errCode, errDetails);
  }

  return json;
}
