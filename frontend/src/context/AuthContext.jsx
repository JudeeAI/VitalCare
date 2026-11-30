import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const stored = localStorage.getItem("vc_user");
    return stored ? JSON.parse(stored) : null;
  } catch {
    localStorage.removeItem("vc_user");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("vc_token");
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .getProfile()
      .then((profile) => {
        localStorage.setItem("vc_user", JSON.stringify(profile));
        setUser(profile);
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem("vc_token");
          localStorage.removeItem("vc_user");
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: loggedInUser } = await authService.login(email, password);
    localStorage.setItem("vc_token", token);
    localStorage.setItem("vc_user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const { token, user: newUser } = await authService.register(payload);
    localStorage.setItem("vc_token", token);
    localStorage.setItem("vc_user", JSON.stringify(newUser));
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors on logout and always clear local state
    } finally {
      localStorage.removeItem("vc_token");
      localStorage.removeItem("vc_user");
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
