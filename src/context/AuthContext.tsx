// src/context/AuthContext.tsx
import {
  createContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { isLoggedIn, clearSession, getAccessToken, getDeviceId } from '../lib/auth';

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

function loadUserFromStorage(): User | null {
  try {
    const raw = sessionStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistUser(user: User | null) {
  if (user) {
    sessionStorage.setItem('auth_user', JSON.stringify(user));
  } else {
    sessionStorage.removeItem('auth_user');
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

    fetch(`${API_BASE}/api/v1/auth/me`, {
      headers: {
        'Authorization': `Bearer ${getAccessToken()}`,
        'X-Device-Id':   getDeviceId(),
      },
    })
      .then(async (res) => {
        if (res.ok) {
          const data: User = await res.json();
          setUser(data);
        } else {
          clearSession();
          persistUser(null);
        }
      })
      .catch(() => {
        clearSession();
        persistUser(null);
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