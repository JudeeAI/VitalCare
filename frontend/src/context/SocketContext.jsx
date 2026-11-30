import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [lastAlert, setLastAlert] = useState(null);
  const [lastDashboardEvent, setLastDashboardEvent] = useState(null);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      return undefined;
    }

    const token = localStorage.getItem("vc_token");
    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined; // undefined = same-origin (proxied in dev)

    const instance = io(socketUrl, {
      withCredentials: true,
      auth: token ? { token } : undefined,
    });

    setSocket(instance);

    instance.on("new_alert", (alert) => setLastAlert(alert));
    instance.on("dashboard_update", (payload) =>
      setLastDashboardEvent({ ...payload, receivedAt: Date.now() })
    );

    return () => {
      instance.disconnect();
      setSocket(null);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, lastAlert, lastDashboardEvent }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within a SocketProvider");
  return ctx;
}
