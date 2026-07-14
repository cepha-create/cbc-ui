// src/context/AuthContext.tsx
import {
  createContext,
  useEffect,
  useState,
  useRef,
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

  // FIX: mount effect, the polling interval/visibility check, and the
  // session-saved validator could all independently call /me around the
  // same moment (e.g. right when a closed tab is reopened — mount fires,
  // visibilitychange fires, and if a session-saved event is also in
  // flight, that's a third caller). Each one saw the token as expired,
  // triggered its own refreshTokens() call, and all hit Supabase with
  // the SAME already-dead token in a tight burst — which is exactly the
  // "Bad jwt" / "Refresh token already used" storm seen in the Supabase
  // auth logs, severe enough to trip Supabase's own abuse-detection
  // block. This shared promise ensures only one /me validation is ever
  // in flight at a time; every caller (mount, poll, visibility, session-
  // saved) awaits and reuses the same result instead of firing its own
  // independent request.
  const meValidationRef = useRef<Promise<User | null> | null>(null);

  const validateSession = (): Promise<User | null> => {
    if (meValidationRef.current) return meValidationRef.current;

    meValidationRef.current = (async () => {
      try {
        const res = await apiFetch('/api/v1/auth/me');
        if (res.ok) {
          const data: User = await res.json();
          setUser(data);
          return data;
        }
        if (res.status === 401 || res.status === 403) {
          clearSession();
          persistUser(null);
          setUserState(null);
          window.location.replace('/login?reason=expired');
        }
        return null;
      } catch {
        // Network error — do NOT clear the session, this is transient.
        return null;
      } finally {
        meValidationRef.current = null;
      }
    })();

    return meValidationRef.current;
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

    validateSession().finally(() => setLoading(false));
  }, []);

  // FIX (Bug 1, part B): poll /me periodically and on tab focus so a session
  // revoked by a login on another device is caught while this tab stays
  // open, instead of only being caught on next reload or token refresh.
  // Now routed through validateSession() so it can never fire a duplicate
  // /me call alongside the mount effect or the session-saved validator.
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      validateSession();
    }, 45000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        validateSession();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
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
  // Now routed through the same shared validateSession() as everything
  // else, so a login-triggered validation can't overlap with a poll or
  // the mount effect's own check.
  useEffect(() => {
    const onSessionSaved = () => {
      setLoading(true);
      validateSession().finally(() => setLoading(false));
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