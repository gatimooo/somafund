const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const TOKEN_KEY = 'somafund.token';
export const SIGNED_OUT = 'somafund:signed-out';

// Storage can throw (private mode, blocked cookies), so every access is guarded.
export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* the session then lasts until the page is closed */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clear */
    }
  },
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  // An expired or revoked token: forget it and let the app send the person to sign in.
  if (res.status === 401 && token) {
    tokenStore.clear();
    window.dispatchEvent(new Event(SIGNED_OUT));
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.message;
    throw new ApiError(
      Array.isArray(message) ? message.join('. ') : (message ?? 'Something went wrong. Please try again.'),
      res.status,
    );
  }
  return data;
}
