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
// Fired only on the actual offline -> online transition, not on every
// routine successful request. App.tsx listens to this one (not
// BACKEND_REACHABLE_EVENT) to avoid re-fetching data on every request.
export const BACKEND_RECOVERED_EVENT   = 'backend:recovered';

const CLOUDFLARE_UNREACHABLE_STATUSES = [521, 522, 523, 524, 530];

interface BackendStatusValue {
  online: boolean;
}

const BackendStatusContext = createContext<BackendStatusValue>({ online: true });

export function BackendStatusProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const goOffline = () => setOnline(false);
    const goOnline  = () => {
      setOnline(prev => {
        if (!prev) {
          // was offline, now reachable — real recovery, not just a
          // routine successful request.
          window.dispatchEvent(new Event(BACKEND_RECOVERED_EVENT));
        }
        return true;
      });
    };

    window.addEventListener(BACKEND_UNREACHABLE_EVENT, goOffline);
    window.addEventListener(BACKEND_REACHABLE_EVENT, goOnline);

    return () => {
      window.removeEventListener(BACKEND_UNREACHABLE_EVENT, goOffline);
      window.removeEventListener(BACKEND_REACHABLE_EVENT, goOnline);
    };
  }, []);

  // Active recovery check — while offline, poll the backend every 5s
  // (independent of the 45s auth poll and independent of whether the
  // user is still logged in) so the banner clears itself as soon as the
  // server comes back, instead of waiting on the next incidental
  // apiFetch call or a manual reload.
  useEffect(() => {
    if (online) return;

    const retry = () => {
      fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1/auth/me`, {
        method: 'GET',
      })
        .then((res) => {
          if (!CLOUDFLARE_UNREACHABLE_STATUSES.includes(res.status)) {
            window.dispatchEvent(new Event(BACKEND_REACHABLE_EVENT));
          }
        })
        .catch(() => {
          // still down, keep retrying
        });
    };

    const interval = setInterval(retry, 5000);
    return () => clearInterval(interval);
  }, [online]);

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
    <>
      <style>{`
        @keyframes backend-status-slide-down {
          from { transform: translate(-50%, -20px); opacity: 0; }
          to   { transform: translate(-50%, 0);      opacity: 1; }
        }
        @keyframes backend-status-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.4; transform: scale(0.75); }
        }
      `}</style>
      <div
        role="status"
        style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 20px',
          borderRadius: 999,
          background: 'rgba(15, 30, 29, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: '1px solid rgba(45, 212, 191, 0.18)',
          boxShadow:
            '0 8px 24px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(45, 212, 191, 0.05), 0 0 20px rgba(45, 212, 191, 0.08)',
          color: '#E4FBF7',
          fontSize: 13.5,
          fontWeight: 500,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          letterSpacing: '0.01em',
          lineHeight: 1.4,
          animation: 'backend-status-slide-down 0.35s ease-out',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#2DD4BF',
            boxShadow: '0 0 8px rgba(45, 212, 191, 0.8)',
            animation: 'backend-status-pulse 1.4s ease-in-out infinite',
            flexShrink: 0,
          }}
        />
        <span>
          Reconnecting to server
          <span style={{ color: 'rgba(228, 251, 247, 0.55)', fontWeight: 400 }}>…</span>
        </span>
      </div>
    </>
  );
}