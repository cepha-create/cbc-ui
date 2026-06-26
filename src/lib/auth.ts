// src/lib/auth.ts

const KEYS = {
  access_token:  'access_token',
  refresh_token: 'refresh_token',
  expires_at:    'expires_at',
  device_id:     'device_id',
} as const;

// ── Device ID ────────────────────────────────────────────────────────────────
// Generated once per browser, never cleared (survives logout so the same
// device keeps the same ID when the user logs back in).
export function getDeviceId(): string {
  let id = localStorage.getItem(KEYS.device_id);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEYS.device_id, id);
  }
  return id;
}

// ── Session helpers ───────────────────────────────────────────────────────────
export interface AuthData {
  access_token:  string;
  refresh_token: string;
  expires_at?:   number;   // unix seconds  (preferred)
  expires_in?:   number;   // seconds from now (fallback)
  user_id:       string;
}

export function saveSession(data: AuthData): void {
  localStorage.setItem(KEYS.access_token,  data.access_token);
  localStorage.setItem(KEYS.refresh_token, data.refresh_token);
  const expiresAt =
    data.expires_at ?? Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600);
  localStorage.setItem(KEYS.expires_at, String(expiresAt));
}

export function clearSession(): void {
  // Keep device_id so the same browser keeps its identity after re-login
  localStorage.removeItem(KEYS.access_token);
  localStorage.removeItem(KEYS.refresh_token);
  localStorage.removeItem(KEYS.expires_at);
}

export function getAccessToken(): string | null {
  return localStorage.getItem(KEYS.access_token);
}

export function isLoggedIn(): boolean {
  return !!getAccessToken();
}

function isTokenExpiringSoon(): boolean {
  const expiresAt = parseInt(localStorage.getItem(KEYS.expires_at) ?? '0', 10);
  const nowPlus60 = Math.floor(Date.now() / 1000) + 60; // refresh 60 s before expiry
  return nowPlus60 >= expiresAt;
}

// ── Silent refresh ────────────────────────────────────────────────────────────
// Only one refresh runs at a time even if multiple requests fire concurrently.
let refreshPromise: Promise<string> | null = null;

async function refreshTokens(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh_token = localStorage.getItem(KEYS.refresh_token);
    if (!refresh_token) throw new Error('No refresh token');

    let res: Response;
    try {
      res = await fetch('/api/v1/auth/refresh', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ refresh_token, device_id: getDeviceId() }),
      });
    } catch (networkErr) {
      // Network failure (no internet, backend restarting, etc.) —
      // do NOT clear the session. The user is still "logged in" as far as
      // we know; we just can't reach the server right now. Let the caller
      // handle the failure and retry on the next request.
      throw new Error('Network error during refresh — will retry');
    }

    if (!res.ok) {
      // Only clear the session and force re-login on a definitive auth
      // rejection (401/403) — these mean the refresh token is genuinely
      // invalid or revoked, not a transient server issue.
      if (res.status === 401 || res.status === 403) {
        clearSession();
        window.location.href = '/login';
        throw new Error('Session expired');
      }
      // For 5xx or other errors, throw without clearing — same as network
      // failure: we don't know if the token is actually invalid yet.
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
// Use this instead of fetch() for every protected API call.
export async function apiFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  // Proactively refresh if token is about to expire
  if (isTokenExpiringSoon()) {
    await refreshTokens();
  }

  const headers = new Headers({
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
    Authorization:  `Bearer ${getAccessToken()}`,
    'X-Device-Id':  getDeviceId(),
  });

  const response = await fetch(url, { ...options, headers });

  // Token rejected mid-flight — try one silent refresh then retry
  if (response.status === 401) {
    try {
      const newToken = await refreshTokens();
      headers.set('Authorization', `Bearer ${newToken}`);
      return fetch(url, { ...options, headers });
    } catch {
      return response; // refresh failed; caller gets the 401
    }
  }

  return response;
}

// ── logout ────────────────────────────────────────────────────────────────────
export async function logout(): Promise<void> {
  const token = getAccessToken();
  if (token) {
    await fetch('/api/v1/auth/logout', {
      method:  'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Device-Id': getDeviceId(),
      },
    }).catch(() => {}); // best-effort; clear locally regardless
  }
  clearSession();
  window.location.href = '/login';
}