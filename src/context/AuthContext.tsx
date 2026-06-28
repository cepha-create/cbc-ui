// src/context/AuthContext.tsx
import {
  createContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { isLoggedIn, clearSession, apiFetch } from '../lib/auth';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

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

// Fix 1: localStorage instead of sessionStorage — sessionStorage is wiped
// when the browser tab closes, logging the user out every session.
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
  const [loading, setLoading]   = useState(() => isLoggedIn() && !loadUserFromStorage());

  const setUser = (u: User | null) => {
    persistUser(u);
    setUserState(u);
  };

  useEffect(() => {
    if (user || !isLoggedIn()) {
      setLoading(false);
      return;
    }

    // Fix 2: apiFetch instead of raw fetch so an expired access token is
    // silently refreshed and retried instead of immediately returning 401.
    apiFetch(`${API_BASE}/api/v1/auth/me`)
      .then(async (res) => {
        if (res.ok) {
          const data: User = await res.json();
          setUser(data);
        } else {
          // Only clear on a definitive auth rejection
          if (res.status === 401 || res.status === 403) {
            clearSession();
            persistUser(null);
          }
          // 5xx — keep user logged in, let them retry
        }
      })
      .catch(() => {
        // Fix 3: network error ≠ invalid token — do NOT clear the session.
        // Server may just be temporarily unreachable.
      })
      .finally(() => setLoading(false));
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