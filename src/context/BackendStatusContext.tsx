// src/context/BackendStatusContext.tsx
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export const BACKEND_UNREACHABLE_EVENT = 'backend:unreachable';
export const BACKEND_REACHABLE_EVENT   = 'backend:reachable';

interface BackendStatusValue {
  online: boolean;
}

const BackendStatusContext = createContext<BackendStatusValue>({ online: true });

export function BackendStatusProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const goOffline = () => setOnline(false);
    const goOnline  = () => setOnline(true);

    window.addEventListener(BACKEND_UNREACHABLE_EVENT, goOffline);
    window.addEventListener(BACKEND_REACHABLE_EVENT, goOnline);

    return () => {
      window.removeEventListener(BACKEND_UNREACHABLE_EVENT, goOffline);
      window.removeEventListener(BACKEND_REACHABLE_EVENT, goOnline);
    };
  }, []);

  return (
    <BackendStatusContext.Provider value={{ online }}>
      {children}
      {!online && <BackendStatusBanner />}
    </BackendStatusContext.Provider>
  );
}

export function useBackendStatus() {
  return useContext(BackendStatusContext);
}

function BackendStatusBanner() {
  return (
    <div
      role="status"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: '#B7791F',
        color: '#fff',
        textAlign: 'center',
        padding: '8px 12px',
        fontSize: '14px',
        fontFamily: 'sans-serif',
      }}
    >
      Reconnecting to server…
    </div>
  );
}