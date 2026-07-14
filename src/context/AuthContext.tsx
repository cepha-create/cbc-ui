// src/context/AuthContext.tsx
import {
  createContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { isLoggedIn, clearSession, apiFetch, SESSION_CLEARED_EVENT, SESSION_SAVED_EVENT } from '../lib/auth';


export interface User {
  user_id: string;
  email:   string;
}

export interface AuthContextValue {
  user:    User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout:  () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function loadUserFromStorage(): User | null {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistUser(user: User | null) {
  if (user) {
    localStorage.setItem('auth_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('auth_user');
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,    setUserState] = useState<User | null>(loadUserFromStorage);
  const [loading, setLoading]   = useState(() => isLoggedIn());

  const setUser = (u: User | null) => {
    persistUser(u);
    setUserState(u);
  };

  // FIX (Bug 1, part A): previously this bailed out early if a cached `user`
  // already existed in localStorage, meaning /me — the only call that checks
  // session revocation — never ran on reload for an already-cached user.
  // Now it always validates against /me on mount whenever a token exists.
  // The cached user is used only as instant UI paint via initial useState
  // above; this effect is the source of truth and will clear it if revoked.
  useEffect(() => {
    if (!isLoggedIn()) {
      setLoading(false);
      return;
    }

    apiFetch('/api/v1/auth/me')
      .then(async (res) => {
        if (res.ok) {
          const data: User = await res.json();
          setUser(data);
        } else {
          if (res.status === 401 || res.status === 403) {
            clearSession();
            persistUser(null);
            setUserState(null);
            window.location.replace('/login');
          }
        }
      })
      .catch(() => {
        // Network error — do NOT clear the session.
      })
      .finally(() => setLoading(false));
  }, []);

  // FIX (Bug 1, part B): poll /me periodically and on tab focus so a session
  // revoked by a login on another device is caught while this tab stays
  // open, instead of only being caught on next reload or token refresh.
  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const check = () => {
      apiFetch('/api/v1/auth/me')
        .then((res) => {
          if (cancelled) return;
          if (res.status === 401 || res.status === 403) {
            clearSession();
            persistUser(null);
            setUserState(null);
            window.location.replace('/login');
          }
        })
        .catch(() => {
          // Network error — don't log the user out on transient failures.
        });
    };

    const interval = setInterval(check, 45000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [user]);

  // FIX: syncs React's in-memory user state the instant a session is
  // cleared (from this tab's own logout, a failed refresh, or a revoked
  // device), instead of relying solely on `window.location.href`, which
  // browsers can silently block/delay on a backgrounded tab — leaving the
  // UI showing "logged in" while every real API call was already failing.
  useEffect(() => {
    const onSessionCleared = () => {
      setUserState(null);
    };
    window.addEventListener(SESSION_CLEARED_EVENT, onSessionCleared);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, onSessionCleared);
  }, []);

  // When a new session is saved (tokens written to localStorage), validate
  // the session with `/api/v1/auth/me` before treating the app as logged-in.
  useEffect(() => {
    const onSessionSaved = () => {
      let cancelled = false;

      const validate = async () => {
        setLoading(true);
        try {
          // Retry a few times with small backoff to account for DB/replica
          // propagation delays that may briefly make the session invisible.
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              const res = await apiFetch('/api/v1/auth/me');
              if (res.ok) {
                const data: User = await res.json();
                if (cancelled) return;
                setUser(data);
                return;
              }
              if (res.status === 401 || res.status === 403) {
                // Session rejected by backend — clear and force login.
                clearSession();
                persistUser(null);
                setUserState(null);
                window.location.replace('/login');
                return;
              }
            } catch (e) {
              // network error — fallthrough to retry
            }

            // small backoff
            await new Promise((r) => setTimeout(r, attempt === 0 ? 200 : 500));
          }
        } finally {
          setLoading(false);
        }
      };

      validate();
      return () => {
        cancelled = true;
      };
    };

    window.addEventListener(SESSION_SAVED_EVENT, onSessionSaved);
    return () => window.removeEventListener(SESSION_SAVED_EVENT, onSessionSaved);
  }, []);

  const handleLogout = async () => {
    const { logout } = await import('../lib/auth');
    await logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout: handleLogout }}>
      {children}
    </AuthContext.Provider>
  );
}