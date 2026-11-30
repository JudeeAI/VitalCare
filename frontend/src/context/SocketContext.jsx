import { createContext, useContext, useEffect, useRef, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);
const REFRESH_INTERVAL_MS = 20_000;

// Vercel functions cannot keep a Socket.IO server alive. Poll the existing
// authenticated alert endpoint instead, while keeping the same refresh signals
// for dashboard, vitals, alerts, and notification components.
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [lastAlert, setLastAlert] = useState(null);
  const [lastDashboardEvent, setLastDashboardEvent] = useState(null);
  const lastAlertId = useRef(null);
  const hasLoadedBaseline = useRef(false);

  useEffect(() => {
    let active = true;
    let requestInFlight = false;
    lastAlertId.current = null;
    hasLoadedBaseline.current = false;
    setLastAlert(null);

    if (!user) {
      setLastDashboardEvent(null);
      return undefined;
    }

    const refresh = async () => {
      if (!active || requestInFlight || document.visibilityState === "hidden") return;
      requestInFlight = true;
      try {
        const { data } = await api.get("/alerts", { params: { page: 1, limit: 1 } });
        if (!active) return;

        const latest = data.data?.alerts?.[0];
        const latestId = latest?._id ? String(latest._id) : null;
        if (!hasLoadedBaseline.current) {
          lastAlertId.current = latestId;
          hasLoadedBaseline.current = true;
        } else if (latest && latestId && latestId !== lastAlertId.current) {
          lastAlertId.current = latestId;
          setLastAlert(latest);
        }

        setLastDashboardEvent({ type: "vital_poll", receivedAt: Date.now() });
      } catch {
        // Keep the workspace usable during brief network/API interruptions;
        // the next poll will retry and the pages already show their own errors.
      } finally {
        requestInFlight = false;
      }
    };

    refresh();
    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket: null, lastAlert, lastDashboardEvent }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within a SocketProvider");
  return ctx;
}
