// src/lib/auth.ts

const KEYS = {
  access_token:  'access_token',
  refresh_token: 'refresh_token',
  expires_at:    'expires_at',
  device_id:     'device_id',
  user_id:       'user_id',
} as const;

// Base URL — empty string in dev (Vite proxy handles it),
// full backend URL in production via VITE_API_URL env var.
const API_BASE = import.meta.env.VITE_API_URL ?? '';

// ── Backend connectivity signaling ──────────────────────────────────────────
export const BACKEND_UNREACHABLE_EVENT = 'backend:unreachable';
export const BACKEND_REACHABLE_EVENT   = 'backend:reachable';

export class BackendUnreachableError extends Error {
  constructor() {
    super('Backend unreachable');
    this.name = 'BackendUnreachableError';
  }
}

function markBackendUnreachable(): void {
  window.dispatchEvent(new Event(BACKEND_UNREACHABLE_EVENT));
}

function markBackendReachable(): void {
  window.dispatchEvent(new Event(BACKEND_REACHABLE_EVENT));
}

function isCloudflareUnreachableStatus(status: number): boolean {
  // 521-524: origin down/unreachable/timeout. 530: Cloudflare-level error
  // (often tunnel down). These come back as real HTTP responses, not
  // thrown fetch errors, so they need explicit handling here rather than
  // relying on fetch() throwing.
  return status === 521 || status === 522 || status === 523 || status === 524 || status === 530;
}

// ── Device ID ────────────────────────────────────────────────────────────────
export function getDeviceId(): string {
  let id = localStorage.getItem(KEYS.device_id);
  if (!id) {
    // crypto.randomUUID() is unavailable in older Android WebViews —
    // fall back to a Math.random-based ID that's stable-per-browser,
    // which is all we need for device session tracking.
    id = typeof crypto?.randomUUID === 'function'
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(KEYS.device_id, id);
  }
  return id;
}

// ── Session helpers ───────────────────────────────────────────────────────────
export interface AuthData {
  access_token:  string;
  refresh_token: string;
  expires_at?:   number;
  expires_in?:   number;
  user_id?:      string;  // optional — not returned by /refresh, only login/register
}

export function saveSession(data: AuthData): void {
  localStorage.setItem(KEYS.access_token,  data.access_token);
  localStorage.setItem(KEYS.refresh_token, data.refresh_token);
  // Only update user_id if present — preserves the existing value on silent
  // token refresh (which doesn't return user_id but same user is still active).
  if (data.user_id) localStorage.setItem(KEYS.user_id, data.user_id);
  const expiresAt =
    data.expires_at ?? Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600);
  localStorage.setItem(KEYS.expires_at, String(expiresAt));
  // Notify listeners that a session was saved so the app can validate it
  // with the backend before treating the UI as logged-in.
  try {
    window.dispatchEvent(new Event('auth:session-saved'));
  } catch {}
}

// Event name the React app listens for to sync its in-memory auth state
// the moment tokens are cleared — see AuthContext.tsx.
export const SESSION_CLEARED_EVENT = 'auth:session-cleared';
export const SESSION_SAVED_EVENT = 'auth:session-saved';

export function clearSession(): void {
  localStorage.removeItem(KEYS.access_token);
  localStorage.removeItem(KEYS.refresh_token);
  localStorage.removeItem(KEYS.expires_at);
  localStorage.removeItem(KEYS.user_id);

  // FIX: previously, the only way the React app found out a session had
  // been cleared was via `window.location.href = '/login'` doing a hard
  // navigation. Browsers (esp. mobile) can silently block/delay that
  // navigation on a backgrounded tab — localStorage would already be
  // empty, but React's in-memory `user` state would keep showing
  // "logged in" until the tab was foregrounded/reloaded, while every
  // real API call was already failing. Dispatching this event lets
  // AuthContext update its state immediately and unconditionally,
  // regardless of whether the browser allows the navigation to happen.
  window.dispatchEvent(new Event(SESSION_CLEARED_EVENT));
}

export function getAccessToken(): string | null {
  return localStorage.getItem(KEYS.access_token);
}

export function getUserId(): string | null {
  return localStorage.getItem(KEYS.user_id);
}

export function isLoggedIn(): boolean {
  return !!getAccessToken();
}

function isTokenExpiringSoon(): boolean {
  const expiresAt = parseInt(localStorage.getItem(KEYS.expires_at) ?? '0', 10);
  const nowPlus60 = Math.floor(Date.now() / 1000) + 60;
  return nowPlus60 >= expiresAt;
}

// ── Silent refresh ────────────────────────────────────────────────────────────
// Single in-flight promise — concurrent calls all await the same refresh
// rather than each firing a separate request (which would cause Supabase
// to rotate the token mid-flight and invalidate the others).
let refreshPromise: Promise<string> | null = null;

async function refreshTokens(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh_token = localStorage.getItem(KEYS.refresh_token);
    if (!refresh_token) throw new Error('No refresh token');

    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ refresh_token, device_id: getDeviceId() }),
      });
      if (isCloudflareUnreachableStatus(res.status)) {
        markBackendUnreachable();
        throw new Error('Network error during refresh — will retry');
      }
      markBackendReachable();
    } catch (networkErr) {
      markBackendUnreachable();
      throw new Error('Network error during refresh — will retry');
    }

    if (!res.ok) {
      let body: any = {};
      try {
        body = await res.json();
      } catch {}

      const currentRefreshToken = localStorage.getItem(KEYS.refresh_token);
      const currentAccessToken = localStorage.getItem(KEYS.access_token);
      const isRefreshRace =
        res.status === 409 ||
        body?.detail === "refresh_token_already_used" ||
        body?.error_code === "refresh_token_already_used";

      // FIX: only trust the existing tokens if they're not ALSO about to
      // expire. Previously this returned currentAccessToken on any 409
      // as long as *something* was in localStorage, even if that token
      // was the same stale one that triggered this refresh attempt in
      // the first place — guaranteeing an immediate re-401. Now we only
      // treat this as a genuine "another tab already refreshed" race if
      // the current token still has real time left on it.
      if (isRefreshRace && currentRefreshToken && currentAccessToken && !isTokenExpiringSoon()) {
        return currentAccessToken;
      }

      if (res.status === 401 || res.status === 403 || isRefreshRace) {
        clearSession();
        window.location.replace('/login?reason=expired');
        throw new Error('Session expired');
      }

      throw new Error(`Refresh failed with status ${res.status}`);
    }

    const data: AuthData = await res.json();
    saveSession(data);
    return data.access_token;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

// ── apiFetch ──────────────────────────────────────────────────────────────────
export async function apiFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  if (isTokenExpiringSoon()) {
    // FIX: this call was previously unguarded — if refreshTokens() threw
    // (e.g. a genuinely expired/invalid session), the error propagated
    // uncaught out of apiFetch instead of cleanly redirecting to login.
    // refreshTokens() already handles clearSession() + redirect
    // internally for real failures, so on a throw here we just stop
    // this apiFetch call and return a 401 rather than letting the
    // error bubble up uncaught.
    try {
      await refreshTokens();
    } catch {
      return new Response(null, { status: 401 });
    }
  }

  // Don't force a JSON Content-Type when sending FormData — the browser
  // needs to set its own `multipart/form-data; boundary=...` header, and
  // a unique boundary can't be supplied manually. Forcing/blanking this
  // header breaks the backend's multipart form parsing.
  const isFormData = options.body instanceof FormData;

  const headers = new Headers({
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
    Authorization:  `Bearer ${getAccessToken()}`,
    'X-Device-Id':  getDeviceId(),
  });

  let response: Response;
  try {
    response = await fetch(API_BASE + url, { ...options, headers });
    if (isCloudflareUnreachableStatus(response.status)) {
      markBackendUnreachable();
      throw new BackendUnreachableError();
    }
    markBackendReachable();
  } catch (err) {
    if (err instanceof BackendUnreachableError) throw err;
    markBackendUnreachable();
    throw new BackendUnreachableError();
  }

  if (response.status === 401) {
    try {
      const newToken = await refreshTokens();
      headers.set('Authorization', `Bearer ${newToken}`);
      let retryResponse: Response;
      try {
        retryResponse = await fetch(API_BASE + url, { ...options, headers });
        if (isCloudflareUnreachableStatus(retryResponse.status)) {
          markBackendUnreachable();
          throw new BackendUnreachableError();
        }
        markBackendReachable();
      } catch (err) {
        if (err instanceof BackendUnreachableError) throw err;
        markBackendUnreachable();
        throw new BackendUnreachableError();
      }
      return retryResponse;
    } catch (err) {
      console.error('Authentication refresh failed:', err);

      // If we got here, refresh couldn't recover the session.
      // Ensure the UI is fully reset before returning the 401.
      clearSession();
      window.location.replace('/login?reason=expired');

      return response;
    }
  }

  return response;
}

// ── logout ────────────────────────────────────────────────────────────────────
export async function logout(): Promise<void> {
  const token = getAccessToken();
  if (token) {
    await fetch(`${API_BASE}/api/v1/auth/logout`, {
      method:  'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Device-Id': getDeviceId(),
      },
    }).catch(() => {});
  }
  clearSession();
  window.location.replace('/login');
}