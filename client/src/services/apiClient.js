import { auth } from '../config/firebase.js';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').trim();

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
    const errMsg = json?.error?.message || `Request failed (${response.status})`;
    const errCode = json?.error?.code || 'REQUEST_FAILED';
    const errDetails = json?.error?.details || [];
    throw new ApiError(errMsg, response.status, errCode, errDetails);
  }

  return json;
}
